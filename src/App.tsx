import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { AllChannelsPage } from './components/AllChannelsPage';
import { BandSignalsPage } from './components/BandSignalsPage';
import { ControlColumn } from './components/ControlColumn';
import { GlobalSearchPage } from './components/GlobalSearchPage';
import { OfflineVaultPage } from './components/OfflineVaultPage';
import { PresetsPage } from './components/PresetsPage';
import { SettingsPage, type ReceiverSettings } from './components/SettingsPage';
import { SpectrumPage } from './components/SpectrumPage';
import { StationTray, type TrayTab } from './components/StationTray';
import { TopBar, type ActivePage } from './components/TopBar';
import type {
  BandId,
  ModulationMode,
  RadioStation,
  SavedPreset,
  SignalTelemetry,
} from './types/radio';
import { RadioAudioEngine } from './utils/audioEngine';
import {
  BANDS,
  clampFrequency,
  computeSignalTelemetry,
} from './utils/bands';
import {
  clearAllBandCache,
  deleteOfflineClip,
  listOfflineClips,
  loadBandCache,
  saveBandCache,
  saveOfflineClip,
  type OfflineClip,
} from './utils/offlineStore';

const PRESETS_STORAGE_KEY = 'tarang_receiver_presets_v1';
const SETTINGS_STORAGE_KEY = 'tarang_receiver_settings_v1';

const DEFAULT_SETTINGS: ReceiverSettings = {
  autoReconnect: true,
  offlineBeacon: true,
  showPeakLabels: true,
  defaultZoom: 1,
};

function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = window.localStorage.getItem(PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadSettings(): ReceiverSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<ReceiverSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const audioEngineRef = useRef<RadioAudioEngine | null>(null);
  if (!audioEngineRef.current) {
    audioEngineRef.current = new RadioAudioEngine();
  }
  const audioEngine = audioEngineRef.current;

  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [activePage, setActivePage] = useState<ActivePage>('tuner');

  const [bandId, setBandId] = useState<BandId>('india');
  const [stations, setStations] = useState<RadioStation[]>([]);
  const [isLoadingStations, setIsLoadingStations] = useState<boolean>(true);
  const [isUsingOfflineCache, setIsUsingOfflineCache] = useState<boolean>(false);
  const [stationsError, setStationsError] = useState<string | null>(null);

  const [tunedFreq, setTunedFreq] = useState<number>(98.3);
  const [settings, setSettings] = useState<ReceiverSettings>(() => loadSettings());
  const [scaleZoom, setScaleZoom] = useState<number>(() => loadSettings().defaultZoom);
  const [panOffset, setPanOffset] = useState<number>(0);

  const [isPoweredOn, setIsPoweredOn] = useState<boolean>(false);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [modulation, setModulation] = useState<ModulationMode>('WFM');
  const [volume, setVolume] = useState<number>(0.8);
  const [squelchDbm, setSquelchDbm] = useState<number>(-105);
  const [staticEnabled, setStaticEnabled] = useState<boolean>(true);

  const [streamState, setStreamState] = useState<SignalTelemetry['streamState']>('idle');
  const [streamSource, setStreamSource] = useState<SignalTelemetry['streamSource']>('none');

  const [trayTab, setTrayTab] = useState<TrayTab>('guide');
  const [searchResults, setSearchResults] = useState<RadioStation[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [presets, setPresets] = useState<SavedPreset[]>(() => loadSavedPresets());
  const [offlineClips, setOfflineClips] = useState<OfflineClip[]>([]);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);

  const trayRef = useRef<HTMLDivElement | null>(null);

  const band = BANDS[bandId];

  useEffect(() => {
    audioEngine.setStatusCallback((state, source) => {
      setStreamState(state);
      setStreamSource(source);
    });
    return () => {
      audioEngine.dispose();
    };
  }, [audioEngine]);

  useEffect(() => {
    listOfflineClips()
      .then(setOfflineClips)
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch {
      // Ignore storage errors
    }
  }, [presets]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  const fetchBandStations = useCallback(
    async (targetBand: BandId, preserveFreq = false) => {
      setIsLoadingStations(true);
      setStationsError(null);

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        const cached = loadBandCache(targetBand);
        setStations(cached.stations);
        setIsUsingOfflineCache(true);
        if (!preserveFreq && cached.stations.length > 0) {
          setTunedFreq(cached.stations[0].frequency);
        }
        setIsLoadingStations(false);
        return;
      }

      try {
        const resp = await fetch(`/api/stations?band=${encodeURIComponent(targetBand)}&limit=56`);
        if (!resp.ok) {
          throw new Error('Could not reach signal directory');
        }
        const json = (await resp.json()) as { stations?: RadioStation[] };
        const list = Array.isArray(json.stations) ? json.stations : [];
        if (list.length > 0) {
          saveBandCache(targetBand, list);
          setStations(list);
          setIsUsingOfflineCache(false);
          if (!preserveFreq) {
            setTunedFreq(list[0].frequency);
          }
        } else {
          const cached = loadBandCache(targetBand);
          setStations(cached.stations);
          setIsUsingOfflineCache(true);
        }
      } catch {
        const cached = loadBandCache(targetBand);
        if (cached.stations.length > 0) {
          setStations(cached.stations);
          setIsUsingOfflineCache(true);
          if (!preserveFreq) {
            setTunedFreq(cached.stations[0].frequency);
          }
        } else {
          setStationsError('Unable to load band stations right now.');
        }
      } finally {
        setIsLoadingStations(false);
      }
    },
    []
  );

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      audioEngine.setOnlineStatus(true);
      fetchBandStations(bandId, true);
    };
    const handleOffline = () => {
      setIsOnline(false);
      audioEngine.setOnlineStatus(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [audioEngine, bandId, fetchBandStations]);

  useEffect(() => {
    fetchBandStations(bandId);
  }, [bandId, fetchBandStations]);

  const telemetry = useMemo(
    () =>
      computeSignalTelemetry(
        tunedFreq,
        band,
        stations,
        squelchDbm,
        streamState,
        streamSource,
        isPoweredOn
      ),
    [tunedFreq, band, stations, squelchDbm, streamState, streamSource, isPoweredOn]
  );

  useEffect(() => {
    audioEngine.updateSignalPhysics(telemetry, band.captureRadius);
    if (isPoweredOn && !playingClipId) {
      if (telemetry.isLocked && telemetry.lockedStation && !telemetry.isSquelched) {
        if (!isOnline && !settings.offlineBeacon) {
          audioEngine.tuneStation(null);
        } else {
          audioEngine.tuneStation(telemetry.lockedStation);
        }
      } else {
        audioEngine.tuneStation(null);
      }
    }
  }, [
    audioEngine,
    telemetry,
    band.captureRadius,
    isPoweredOn,
    playingClipId,
    isOnline,
    settings.offlineBeacon,
  ]);

  const ensurePowerOn = useCallback(async () => {
    if (!isPoweredOn) {
      await audioEngine.powerOn();
      setIsPoweredOn(true);
    }
  }, [audioEngine, isPoweredOn]);

  const handleTogglePower = async () => {
    if (isPoweredOn) {
      if (isRecording) {
        const result = await audioEngine.stopRecording();
        setIsRecording(false);
        if (result) {
          const clip: OfflineClip = {
            id: `clip-${Date.now()}`,
            stationName: telemetry.lockedStation?.name || `RF Signal ${tunedFreq}`,
            frequency: tunedFreq,
            unit: band.unit,
            band: bandId,
            durationSec: result.durationSec,
            mimeType: result.mimeType,
            createdAt: new Date().toISOString(),
            blob: result.blob,
          };
          await saveOfflineClip(clip);
          setOfflineClips((prev) => [clip, ...prev]);
        }
      }
      setPlayingClipId(null);
      audioEngine.powerOff();
      setIsPoweredOn(false);
      setIsScanning(false);
      setStreamState('idle');
    } else {
      await audioEngine.powerOn();
      setIsPoweredOn(true);
    }
  };

  const handleToggleRecord = async () => {
    if (!isPoweredOn) return;
    if (isRecording) {
      const result = await audioEngine.stopRecording();
      setIsRecording(false);
      if (result) {
        const clip: OfflineClip = {
          id: `clip-${Date.now()}`,
          stationName: telemetry.lockedStation?.name || `RF Signal ${tunedFreq}`,
          frequency: tunedFreq,
          unit: band.unit,
          band: bandId,
          durationSec: result.durationSec,
          mimeType: result.mimeType,
          createdAt: new Date().toISOString(),
          blob: result.blob,
        };
        await saveOfflineClip(clip);
        setOfflineClips((prev) => [clip, ...prev]);
      }
    } else {
      const started = audioEngine.startRecording();
      setIsRecording(started);
    }
  };

  const handleSelectBand = (nextBand: BandId) => {
    setIsScanning(false);
    setPlayingClipId(null);
    setPanOffset(0);
    audioEngine.stopOfflineClip();
    setBandId(nextBand);
    const nextCfg = BANDS[nextBand];
    setModulation(nextCfg.defaultModulation);
    audioEngine.setModulation(nextCfg.defaultModulation);
    setTunedFreq(nextCfg.minFreq);
  };

  const handleTuneFreq = (nextFreq: number) => {
    setIsScanning(false);
    if (playingClipId) {
      setPlayingClipId(null);
      audioEngine.stopOfflineClip();
    }
    setTunedFreq(clampFrequency(nextFreq, band));
  };

  const handleChangePan = (nextOffset: number) => {
    const maxOffset = (band.maxFreq - band.minFreq) / 2;
    const clamped = Math.max(-maxOffset, Math.min(maxOffset, nextOffset));
    setPanOffset(Number(clamped.toFixed(band.decimals)));
  };

  const handleSeek = (direction: -1 | 1) => {
    if (stations.length === 0) return;
    setIsScanning(false);
    setPanOffset(0);
    if (playingClipId) {
      setPlayingClipId(null);
      audioEngine.stopOfflineClip();
    }
    const sorted = [...stations].sort((a, b) => a.frequency - b.frequency);
    if (direction === 1) {
      const next = sorted.find((s) => s.frequency > tunedFreq + band.stepSmall * 0.5);
      setTunedFreq((next || sorted[0]).frequency);
    } else {
      const prev = [...sorted]
        .reverse()
        .find((s) => s.frequency < tunedFreq - band.stepSmall * 0.5);
      setTunedFreq((prev || sorted[sorted.length - 1]).frequency);
    }
  };

  const scanOriginStationRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isScanning) return;

    const timer = window.setInterval(() => {
      setTunedFreq((prev) => {
        let next = Number((prev + band.stepSmall).toFixed(band.decimals));
        if (next > band.maxFreq) {
          next = band.minFreq;
        }
        const hit = stations.find(
          (s) =>
            Math.abs(s.frequency - next) <= band.stepSmall * 0.65 &&
            s.id !== scanOriginStationRef.current
        );
        if (hit) {
          setIsScanning(false);
          setPanOffset(0);
          return hit.frequency;
        }
        return next;
      });
    }, 65);

    return () => window.clearInterval(timer);
  }, [isScanning, band, stations]);

  const handleToggleScan = async () => {
    if (isScanning) {
      setIsScanning(false);
      return;
    }
    if (playingClipId) {
      setPlayingClipId(null);
      audioEngine.stopOfflineClip();
    }
    setActivePage('tuner');
    await ensurePowerOn();
    scanOriginStationRef.current = telemetry.lockedStation?.id || null;
    setIsScanning(true);
  };

  const handleSelectStation = async (station: RadioStation) => {
    setIsScanning(false);
    setPanOffset(0);
    if (playingClipId) {
      setPlayingClipId(null);
      audioEngine.stopOfflineClip();
    }
    if (activePage !== 'channels') {
      setActivePage('tuner');
    }
    await ensurePowerOn();

    setStations((prev) => {
      if (prev.some((s) => s.id === station.id)) return prev;
      return [...prev, station].sort((a, b) => a.frequency - b.frequency);
    });
    setTunedFreq(station.frequency);
  };

  const handleLoadCountryStations = async (countryCode: string) => {
    try {
      const resp = await fetch(
        `/api/stations?band=${encodeURIComponent(bandId)}&countrycode=${encodeURIComponent(countryCode)}&limit=40`
      );
      if (!resp.ok) return;
      const json = (await resp.json()) as { stations?: RadioStation[] };
      const incoming = Array.isArray(json.stations) ? json.stations : [];
      if (incoming.length > 0) {
        setStations((prev) => {
          const existingIds = new Set(prev.map((s) => s.id));
          const merged = [...prev];
          for (const item of incoming) {
            if (!existingIds.has(item.id)) {
              merged.push(item);
            }
          }
          return merged.sort((a, b) => a.frequency - b.frequency);
        });
      }
    } catch {
      // Ignore transient network errors
    }
  };

  const handleRunGlobalSearch = async (query: string) => {
    if (!isOnline) return;
    setIsSearching(true);
    setSearchError(null);
    try {
      const resp = await fetch(
        `/api/stations?band=${encodeURIComponent(bandId)}&q=${encodeURIComponent(query)}&limit=32`
      );
      if (!resp.ok) throw new Error('Search failed');
      const json = (await resp.json()) as { stations?: RadioStation[] };
      const list = Array.isArray(json.stations) ? json.stations : [];
      setSearchResults(list);
      if (list.length === 0) {
        setSearchError(`No live signals matched "${query}". Try another country, state, or genre.`);
      }
    } catch {
      setSearchError('Unable to reach global signal directory.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleLoadSearchResultsToBand = () => {
    if (searchResults.length === 0) return;
    setStations(searchResults);
    setTunedFreq(searchResults[0].frequency);
    setPanOffset(0);
    setActivePage('tuner');
  };

  const isSavedPreset = Boolean(
    telemetry.lockedStation &&
      presets.some((p) => p.id === telemetry.lockedStation?.id)
  );

  const handleToggleSavePreset = () => {
    const locked = telemetry.lockedStation;
    if (!locked) return;

    setPresets((prev) => {
      if (prev.some((p) => p.id === locked.id)) {
        return prev.filter((p) => p.id !== locked.id);
      }
      const next: SavedPreset = {
        id: locked.id,
        name: locked.name,
        frequency: locked.frequency,
        band: locked.band,
        unit: locked.unit,
        country: locked.country,
        station: locked,
        savedAt: new Date().toISOString(),
      };
      return [next, ...prev];
    });
  };

  const handleSelectPreset = async (preset: SavedPreset) => {
    setIsScanning(false);
    setPanOffset(0);
    setActivePage('tuner');
    if (playingClipId) {
      setPlayingClipId(null);
      audioEngine.stopOfflineClip();
    }
    await ensurePowerOn();
    if (preset.band !== bandId) {
      setBandId(preset.band);
      const nextCfg = BANDS[preset.band];
      setModulation(nextCfg.defaultModulation);
      audioEngine.setModulation(nextCfg.defaultModulation);
    }
    setStations((prev) => {
      if (prev.some((s) => s.id === preset.station.id)) return prev;
      return [...prev, preset.station].sort((a, b) => a.frequency - b.frequency);
    });
    setTunedFreq(preset.frequency);
  };

  const handlePlayOfflineClip = async (clip: OfflineClip) => {
    setIsScanning(false);
    setIsPoweredOn(true);
    setPlayingClipId(clip.id);
    await audioEngine.playOfflineClip(clip.blob, () => {
      setPlayingClipId(null);
    });
  };

  const handleStopOfflineClip = () => {
    setPlayingClipId(null);
    audioEngine.stopOfflineClip();
  };

  const handleDeleteOfflineClip = async (id: string) => {
    if (playingClipId === id) {
      handleStopOfflineClip();
    }
    await deleteOfflineClip(id);
    setOfflineClips((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSelectPage = (page: ActivePage) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateSettings = (patch: Partial<ReceiverSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.defaultZoom !== undefined) {
        setScaleZoom(patch.defaultZoom);
      }
      return next;
    });
  };

  const handleResetDefaults = () => {
    setSettings(DEFAULT_SETTINGS);
    setScaleZoom(DEFAULT_SETTINGS.defaultZoom);
    setPanOffset(0);
    setVolume(0.8);
    audioEngine.setVolume(0.8);
    setSquelchDbm(-105);
    setStaticEnabled(true);
    audioEngine.setStaticEnabled(true);
    const defaultMod = band.defaultModulation;
    setModulation(defaultMod);
    audioEngine.setModulation(defaultMod);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#07090E] text-slate-100">
      <TopBar
        activePage={activePage}
        onSelectPage={handleSelectPage}
        isScanning={isScanning}
        onToggleScan={handleToggleScan}
      />

      {!isOnline && (
        <div
          role="status"
          className="bg-amber-500/15 border-b border-amber-500/40 px-4 sm:px-6 py-2 text-xs text-amber-200 flex items-center justify-center gap-2"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
          <span>
            Offline Mode — Cached bands, CW beacon, and recorded clips are active. Live signal recovery is armed.
          </span>
        </div>
      )}

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-5">
        {activePage === 'spectrum' ? (
          <SpectrumPage
            band={band}
            tunedFreq={tunedFreq}
            stations={stations}
            telemetry={telemetry}
            scaleZoom={scaleZoom}
            panOffset={panOffset}
            showPeakLabels={settings.showPeakLabels}
            isPoweredOn={isPoweredOn}
            audioEngine={audioEngine}
            onTogglePower={handleTogglePower}
            onChangeZoom={setScaleZoom}
            onChangePan={handleChangePan}
            onTuneFreq={handleTuneFreq}
            onBackToTuner={() => handleSelectPage('tuner')}
          />
        ) : activePage === 'channels' ? (
          <AllChannelsPage
            band={band}
            stations={stations}
            lockedStationId={telemetry.lockedStation?.id || null}
            isOnline={isOnline}
            onSelectStation={handleSelectStation}
            onLoadCountryStations={handleLoadCountryStations}
            onBackToTuner={() => handleSelectPage('tuner')}
          />
        ) : activePage === 'signals' ? (
          <BandSignalsPage
            band={band}
            stations={stations}
            lockedStationId={telemetry.lockedStation?.id || null}
            isLoadingStations={isLoadingStations}
            isUsingOfflineCache={isUsingOfflineCache}
            isOnline={isOnline}
            stationsError={stationsError}
            onSelectBand={handleSelectBand}
            onRefreshBand={() => fetchBandStations(bandId, true)}
            onSelectStation={handleSelectStation}
            onBackToTuner={() => handleSelectPage('tuner')}
          />
        ) : activePage === 'search' ? (
          <GlobalSearchPage
            band={band}
            isOnline={isOnline}
            searchResults={searchResults}
            isSearching={isSearching}
            searchError={searchError}
            onRunGlobalSearch={handleRunGlobalSearch}
            onLoadSearchResultsToBand={handleLoadSearchResultsToBand}
            onSelectStation={handleSelectStation}
            onBackToTuner={() => handleSelectPage('tuner')}
          />
        ) : activePage === 'presets' ? (
          <PresetsPage
            presets={presets}
            onSelectPreset={handleSelectPreset}
            onRemovePreset={(id) =>
              setPresets((prev) => prev.filter((p) => p.id !== id))
            }
            onBackToTuner={() => handleSelectPage('tuner')}
          />
        ) : activePage === 'vault' ? (
          <OfflineVaultPage
            offlineClips={offlineClips}
            playingClipId={playingClipId}
            isOnline={isOnline}
            onPlayClip={handlePlayOfflineClip}
            onStopClip={handleStopOfflineClip}
            onDeleteClip={handleDeleteOfflineClip}
            onBackToTuner={() => handleSelectPage('tuner')}
          />
        ) : activePage === 'settings' ? (
          <SettingsPage
            modulation={modulation}
            volume={volume}
            squelchDbm={squelchDbm}
            staticEnabled={staticEnabled}
            settings={settings}
            offlineClipsCount={offlineClips.length}
            onChangeModulation={(mode) => {
              setModulation(mode);
              audioEngine.setModulation(mode);
            }}
            onChangeVolume={(v) => {
              setVolume(v);
              audioEngine.setVolume(v);
            }}
            onChangeSquelch={setSquelchDbm}
            onToggleStatic={() => {
              setStaticEnabled((s) => {
                const next = !s;
                audioEngine.setStaticEnabled(next);
                return next;
              });
            }}
            onUpdateSettings={handleUpdateSettings}
            onClearBandCache={() => {
              clearAllBandCache();
              fetchBandStations(bandId, true);
            }}
            onResetDefaults={handleResetDefaults}
            onBackToTuner={() => handleSelectPage('tuner')}
          />
        ) : (
          <>
            {/* Receiver Console */}
            <ControlColumn
              band={band}
              stations={stations}
              tunedFreq={tunedFreq}
              telemetry={telemetry}
              isPoweredOn={isPoweredOn}
              isOnline={isOnline}
              isScanning={isScanning}
              isRecording={isRecording}
              volume={volume}
              isSavedPreset={isSavedPreset}
              onTogglePower={handleTogglePower}
              onToggleRecord={handleToggleRecord}
              onSelectBand={handleSelectBand}
              onSeek={handleSeek}
              onChangeVolume={(v) => {
                setVolume(v);
                audioEngine.setVolume(v);
              }}
              onToggleSavePreset={handleToggleSavePreset}
              onOpenAllChannels={() => handleSelectPage('channels')}
              onOpenSpectrum={() => handleSelectPage('spectrum')}
              onOpenSettings={() => handleSelectPage('settings')}
            />

            {/* Bottom Signal Directory, Global Search, Saved Presets & Offline Clips Tray */}
            <div ref={trayRef}>
              <StationTray
                activeTab={trayTab}
                onChangeTab={setTrayTab}
                band={band}
                stations={stations}
                lockedStationId={telemetry.lockedStation?.id || null}
                isLoadingStations={isLoadingStations}
                isUsingOfflineCache={isUsingOfflineCache}
                isOnline={isOnline}
                stationsError={stationsError}
                searchResults={searchResults}
                isSearching={isSearching}
                searchError={searchError}
                presets={presets}
                offlineClips={offlineClips}
                playingClipId={playingClipId}
                onRefreshBand={() => fetchBandStations(bandId, true)}
                onOpenAllChannels={() => handleSelectPage('channels')}
                onSelectStation={handleSelectStation}
                onRunGlobalSearch={handleRunGlobalSearch}
                onLoadSearchResultsToBand={handleLoadSearchResultsToBand}
                onSelectPreset={handleSelectPreset}
                onRemovePreset={(id) =>
                  setPresets((prev) => prev.filter((p) => p.id !== id))
                }
                onPlayClip={handlePlayOfflineClip}
                onStopClip={handleStopOfflineClip}
                onDeleteClip={handleDeleteOfflineClip}
              />
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-slate-800/80 px-4 sm:px-6 py-4 text-xs text-slate-500">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Tarang Receiver · Multi-band live broadcast tuner</span>
          <span>Live directory sourced from public internet radio transmitters</span>
        </div>
      </footer>
    </div>
  );
}

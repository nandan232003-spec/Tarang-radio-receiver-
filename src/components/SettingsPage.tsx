import { ArrowLeft, Download, ExternalLink, RotateCcw, Smartphone, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { ModulationMode } from '../types/radio';

const GITHUB_REPO = 'nandan232003-spec/Tarang-radio-receiver-';
const DIRECT_APK_URL = `https://github.com/${GITHUB_REPO}/releases/latest/download/tarang-radio-receiver.apk`;
const RELEASES_URL = `https://github.com/${GITHUB_REPO}/releases`;
const ACTIONS_APK_URL = `https://github.com/${GITHUB_REPO}/actions/workflows/main_tarang.yml`;

export interface ReceiverSettings {
  autoReconnect: boolean;
  offlineBeacon: boolean;
  showPeakLabels: boolean;
  defaultZoom: number;
}

interface SettingsPageProps {
  modulation: ModulationMode;
  volume: number;
  squelchDbm: number;
  staticEnabled: boolean;
  settings: ReceiverSettings;
  offlineClipsCount: number;
  onChangeModulation: (mode: ModulationMode) => void;
  onChangeVolume: (vol: number) => void;
  onChangeSquelch: (dbm: number) => void;
  onToggleStatic: () => void;
  onUpdateSettings: (patch: Partial<ReceiverSettings>) => void;
  onClearBandCache: () => void;
  onResetDefaults: () => void;
  onBackToTuner: () => void;
}

export function SettingsPage({
  modulation,
  volume,
  squelchDbm,
  staticEnabled,
  settings,
  offlineClipsCount,
  onChangeModulation,
  onChangeVolume,
  onChangeSquelch,
  onToggleStatic,
  onUpdateSettings,
  onClearBandCache,
  onResetDefaults,
  onBackToTuner,
}: SettingsPageProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [cacheCleared, setCacheCleared] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [apkUrl, setApkUrl] = useState<string>(DIRECT_APK_URL);

  useEffect(() => {
    let active = true;
    fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { assets?: { name: string; browser_download_url: string }[] } | null) => {
        if (!active) return;
        const asset = data?.assets?.find((a) => a.name.toLowerCase().endsWith('.apk'));
        if (asset?.browser_download_url) {
          setApkUrl(asset.browser_download_url);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleClearCache = () => {
    onClearBandCache();
    setCacheCleared(true);
    window.setTimeout(() => setCacheCleared(false), 2500);
  };

  return (
    <div className="max-w-4xl mx-auto w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-100">
            Receiver Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Configure RF demodulation, squelch sensitivity, offline recovery, and spectrum scale behavior.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToTuner}
          className="inline-flex items-center gap-2 px-4 py-2 rounded bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Tuner</span>
        </button>
      </div>

      {/* Section 1: Demodulation & Audio Processing */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-5 space-y-5">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-sm font-semibold text-slate-100">
            01. Demodulation & Audio Stage
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tune the intermediate frequency filter, audio output gain, and noise squelch gate.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Demodulator Mode */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">
              Demodulator Bandwidth
            </span>
            <div className="grid grid-cols-3 gap-1.5 bg-[#07090E] border border-slate-800 rounded p-1">
              {(
                [
                  { id: 'WFM', desc: 'Wide FM' },
                  { id: 'AM', desc: 'AM Voice' },
                  { id: 'HF', desc: 'HF Narrow' },
                ] as { id: ModulationMode; desc: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeModulation(m.id)}
                  className={`py-2 px-2 rounded text-center transition-colors ${
                    modulation === m.id
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <div className="font-mono text-xs font-semibold">{m.id}</div>
                  <div className="text-[11px] opacity-80">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Inter-station RF Static */}
          <div className="flex items-center justify-between gap-4 bg-[#07090E] border border-slate-800 rounded p-3.5">
            <div>
              <div className="text-xs font-medium text-slate-200">
                Inter-station RF Static
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Synthesize realistic pink static & carrier heterodyne between channels.
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleStatic}
              aria-pressed={staticEnabled}
              className={`px-3.5 py-2 rounded border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                staticEnabled
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                  : 'bg-[#0B0E17] border-slate-800 text-slate-400'
              }`}
            >
              {staticEnabled ? 'Enabled' : 'Muted'}
            </button>
          </div>

          {/* Audio Gain */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="settings-volume" className="font-medium text-slate-300">
                Master Audio Gain
              </label>
              <span className="font-mono text-cyan-300 tabular-nums">
                {Math.round(volume * 100)}%
              </span>
            </div>
            <input
              id="settings-volume"
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={volume}
              onChange={(e) => onChangeVolume(Number(e.target.value))}
              className="w-full rf-slider"
            />
          </div>

          {/* Squelch Threshold */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="settings-squelch" className="font-medium text-slate-300">
                Squelch Gate Threshold
              </label>
              <span className="font-mono text-cyan-300 tabular-nums">
                {squelchDbm <= -104 ? 'Off' : `${squelchDbm} dBm`}
              </span>
            </div>
            <input
              id="settings-squelch"
              type="range"
              min={-105}
              max={-45}
              step={1}
              value={squelchDbm}
              onChange={(e) => onChangeSquelch(Number(e.target.value))}
              className="w-full rf-slider"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Spectrum & Scale Preferences */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-5 space-y-5">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-sm font-semibold text-slate-100">
            02. Spectrum Analyzer & Frequency Scale
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Control frequency ruler zoom magnification and carrier label overlays.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-300">
              Default Scale Zoom Magnification
            </span>
            <div className="grid grid-cols-4 gap-1.5 bg-[#07090E] border border-slate-800 rounded p-1">
              {[0.5, 1, 2, 4].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => onUpdateSettings({ defaultZoom: z })}
                  className={`py-2 rounded font-mono text-xs font-medium transition-colors ${
                    settings.defaultZoom === z
                      ? 'bg-slate-800 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {z}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 bg-[#07090E] border border-slate-800 rounded p-3.5">
            <div>
              <div className="text-xs font-medium text-slate-200">
                Carrier Peak Labels
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Show station names directly above signal peaks on the spectrum canvas.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ showPeakLabels: !settings.showPeakLabels })}
              aria-pressed={settings.showPeakLabels}
              className={`px-3.5 py-2 rounded border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.showPeakLabels
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                  : 'bg-[#0B0E17] border-slate-800 text-slate-400'
              }`}
            >
              {settings.showPeakLabels ? 'Visible' : 'Hidden'}
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Offline Recovery & Storage */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-5 space-y-5">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-sm font-semibold text-slate-100">
            03. Offline Recovery & Local Storage
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage automatic stream reconnection, offline CW beacon fallback, and cached directories.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between gap-4 bg-[#07090E] border border-slate-800 rounded p-3.5">
            <div>
              <div className="text-xs font-medium text-slate-200">
                Auto-Reconnect Dropped Streams
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Automatically retry stalled broadcasts and resume when online returns.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ autoReconnect: !settings.autoReconnect })}
              aria-pressed={settings.autoReconnect}
              className={`px-3.5 py-2 rounded border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.autoReconnect
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                  : 'bg-[#0B0E17] border-slate-800 text-slate-400'
              }`}
            >
              {settings.autoReconnect ? 'On' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4 bg-[#07090E] border border-slate-800 rounded p-3.5">
            <div>
              <div className="text-xs font-medium text-slate-200">
                Offline 1 Hz CW Beacon
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                Synthesize carrier time-ticks on locked frequencies while offline.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ offlineBeacon: !settings.offlineBeacon })}
              aria-pressed={settings.offlineBeacon}
              className={`px-3.5 py-2 rounded border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                settings.offlineBeacon
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                  : 'bg-[#0B0E17] border-slate-800 text-slate-400'
              }`}
            >
              {settings.offlineBeacon ? 'On' : 'Off'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800">
          <div className="text-xs text-slate-400 font-mono tabular-nums">
            Offline Clips Stored: <strong className="text-slate-200">{offlineClipsCount}</strong>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-cyan-500/15 border border-cyan-500/50 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/25 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Install Offline App</span>
              </button>
            )}
            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#07090E] border border-slate-800 text-xs font-medium text-slate-300 hover:text-cyan-300 transition-colors whitespace-nowrap"
              >
                <span>Install on iOS</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleClearCache}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#07090E] border border-slate-800 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-amber-300 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{cacheCleared ? 'Band Cache Cleared' : 'Clear Band Cache'}</span>
            </button>

            <button
              type="button"
              onClick={onResetDefaults}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#07090E] border border-slate-800 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-cyan-300 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>
      </section>

      {/* Section 4: Android APK Download */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-5 space-y-4">
        <div className="border-b border-slate-800 pb-3">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            <span>04. Android APK Download (GitHub Build)</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Download the standalone Android APK built automatically from your GitHub repository.
          </p>
        </div>

        <div className="bg-[#07090E] border border-slate-800 rounded p-3.5 space-y-2">
          <div className="text-xs text-slate-400">Direct APK Download Link:</div>
          <div className="font-mono text-xs text-cyan-300 break-all select-all">
            {apkUrl}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            download="tarang-radio-receiver.apk"
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Download Android APK</span>
          </a>

          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#07090E] border border-slate-800 text-xs font-medium text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>GitHub Releases</span>
          </a>

          <a
            href={ACTIONS_APK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#07090E] border border-slate-800 text-xs font-medium text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            <span>APK Build Workflow</span>
          </a>
        </div>
      </section>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-sm rounded bg-[#0B0E17] border border-slate-700 p-5 space-y-3">
            <h3 className="text-base font-semibold text-slate-100">Install on iPhone / iPad</h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              1. Tap the <strong>Share</strong> button in Safari.<br />
              2. Scroll down and select <strong>Add to Home Screen</strong> for offline access.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full h-9 rounded bg-slate-800 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Download,
  Layers,
  Play,
  RefreshCw,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import type { BandConfig, RadioStation, SavedPreset } from '../types/radio';
import { formatFrequency } from '../utils/bands';
import type { OfflineClip } from '../utils/offlineStore';

export type TrayTab = 'directory' | 'search' | 'presets' | 'clips' | 'guide';

interface StationTrayProps {
  activeTab: TrayTab;
  onChangeTab: (tab: TrayTab) => void;
  band: BandConfig;
  stations: RadioStation[];
  lockedStationId: string | null;
  isLoadingStations: boolean;
  isUsingOfflineCache: boolean;
  isOnline: boolean;
  stationsError: string | null;
  searchResults: RadioStation[];
  isSearching: boolean;
  searchError: string | null;
  presets: SavedPreset[];
  offlineClips: OfflineClip[];
  playingClipId: string | null;
  onRefreshBand: () => void;
  onOpenAllChannels: () => void;
  onSelectStation: (station: RadioStation) => void;
  onRunGlobalSearch: (query: string) => void;
  onLoadSearchResultsToBand: () => void;
  onSelectPreset: (preset: SavedPreset) => void;
  onRemovePreset: (id: string) => void;
  onPlayClip: (clip: OfflineClip) => void;
  onStopClip: () => void;
  onDeleteClip: (id: string) => void;
}

const QUICK_SEARCH_QUERIES = [
  { label: 'India & Hindi', query: 'Hindi' },
  { label: 'All India Radio', query: 'All India' },
  { label: 'BBC World', query: 'BBC' },
  { label: 'Classical', query: 'Classical' },
  { label: 'Jazz', query: 'Jazz' },
  { label: 'Ambient', query: 'Ambient' },
];

export function StationTray({
  activeTab,
  onChangeTab,
  band,
  stations,
  lockedStationId,
  isLoadingStations,
  isUsingOfflineCache,
  isOnline,
  stationsError,
  searchResults,
  isSearching,
  searchError,
  presets,
  offlineClips,
  playingClipId,
  onRefreshBand,
  onOpenAllChannels,
  onSelectStation,
  onRunGlobalSearch,
  onLoadSearchResultsToBand,
  onSelectPreset,
  onRemovePreset,
  onPlayClip,
  onStopClip,
  onDeleteClip,
}: StationTrayProps) {
  const [query, setQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [stateFilter, setStateFilter] = useState<string>('ALL');

  const countries = useMemo(() => {
    const set = new Set<string>();
    stations.forEach((s) => set.add(s.country));
    return Array.from(set).sort();
  }, [stations]);

  const states = useMemo(() => {
    const set = new Set<string>();
    stations
      .filter((s) => countryFilter === 'ALL' || s.country === countryFilter)
      .forEach((s) => set.add(s.state || 'General'));
    return Array.from(set).sort();
  }, [stations, countryFilter]);

  const visibleStations = useMemo(() => {
    return stations.filter((s) => {
      if (countryFilter !== 'ALL' && s.country !== countryFilter) return false;
      if (stateFilter !== 'ALL' && (s.state || 'General') !== stateFilter) return false;
      return true;
    });
  }, [stations, countryFilter, stateFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onRunGlobalSearch(query.trim());
    }
  };

  const handleDownloadClip = (clip: OfflineClip) => {
    const ext = clip.mimeType.includes('ogg') ? 'ogg' : 'webm';
    const url = URL.createObjectURL(clip.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${clip.stationName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${clip.frequency}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <section
      aria-label="Signal Directory and Offline Vault"
      className="bg-[#0B0E17] border border-slate-800 rounded overflow-hidden"
    >
      {/* Tab Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2.5 border-b border-slate-800 bg-[#0D121C]">
        <div className="flex items-center gap-1 overflow-x-auto">
          {(
            [
              { id: 'guide', label: 'Signal Guide' },
            ] as { id: TrayTab; label: string }[]
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-800 text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenAllChannels}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-cyan-500/15 border border-cyan-500/50 text-cyan-300 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>All Channels</span>
          </button>

          {activeTab === 'directory' && (
            <button
              type="button"
              onClick={onRefreshBand}
              disabled={isLoadingStations || !isOnline}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:text-cyan-300 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isLoadingStations ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{isUsingOfflineCache ? 'Cached Band' : 'Refresh Band'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-4">
        {activeTab === 'directory' && (
          <div className="space-y-3">
            {isUsingOfflineCache && (
              <div className="px-3 py-2 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                Loaded saved offline band directory. Live broadcasts automatically resume when your connection returns.
              </div>
            )}

            {/* Country & State Quick Selectors */}
            {stations.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pb-2 border-b border-slate-800/80 text-xs">
                <label className="flex items-center gap-2 text-slate-400">
                  <span>Country</span>
                  <select
                    value={countryFilter}
                    onChange={(e) => {
                      setCountryFilter(e.target.value);
                      setStateFilter('ALL');
                    }}
                    className="h-8 bg-[#07090E] border border-slate-800 rounded px-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="ALL">All Countries ({stations.length})</option>
                    {countries.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex items-center gap-2 text-slate-400">
                  <span>State</span>
                  <select
                    value={stateFilter}
                    onChange={(e) => setStateFilter(e.target.value)}
                    className="h-8 bg-[#07090E] border border-slate-800 rounded px-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                  >
                    <option value="ALL">All States</option>
                    {states.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                {(countryFilter !== 'ALL' || stateFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setCountryFilter('ALL');
                      setStateFilter('ALL');
                    }}
                    className="text-xs text-cyan-400 hover:text-cyan-300 underline underline-offset-4"
                  >
                    Clear filter
                  </button>
                )}
              </div>
            )}

            {isLoadingStations ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Scanning active transmitters across {band.label}...
              </div>
            ) : stationsError && stations.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <p className="text-sm text-rose-400">{stationsError}</p>
                <button
                  type="button"
                  onClick={onRefreshBand}
                  className="px-4 py-2 text-xs font-medium rounded bg-slate-800 text-slate-200 hover:bg-slate-700"
                >
                  Retry Scan
                </button>
              </div>
            ) : visibleStations.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                No transmitters match this country/state filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                      <th className="py-2 pr-4 font-medium">Frequency</th>
                      <th className="py-2 pr-4 font-medium">Station</th>
                      <th className="py-2 pr-4 font-medium hidden sm:table-cell">Country · State</th>
                      <th className="py-2 pr-4 font-medium hidden md:table-cell">Category</th>
                      <th className="py-2 text-right font-medium">Carrier</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70 text-sm">
                    {visibleStations.map((station) => {
                      const isLocked = lockedStationId === station.id;
                      return (
                        <tr
                          key={station.id}
                          onClick={() => onSelectStation(station)}
                          className={`cursor-pointer transition-colors ${
                            isLocked
                              ? 'bg-cyan-500/10 text-slate-100'
                              : 'hover:bg-slate-800/40 text-slate-300'
                          }`}
                        >
                          <td className="py-2.5 pr-4 font-mono text-xs sm:text-sm font-semibold text-cyan-300 tabular-nums whitespace-nowrap">
                            {formatFrequency(station.frequency, band)} {band.unit}
                          </td>
                          <td className="py-2.5 pr-4 max-w-[240px]">
                            <div className="font-medium text-slate-100 truncate">
                              {station.name}
                            </div>
                          </td>
                          <td className="py-2.5 pr-4 text-xs text-slate-400 hidden sm:table-cell whitespace-nowrap">
                            {station.country} <span aria-hidden="true">·</span> {station.state}
                          </td>
                          <td className="py-2.5 pr-4 text-xs text-slate-400 hidden md:table-cell whitespace-nowrap">
                            {station.category}
                          </td>
                          <td className="py-2.5 text-right font-mono text-xs text-slate-300 tabular-nums whitespace-nowrap">
                            {station.baseSignalDbm} dBm
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'search' && (
          <div className="space-y-4">
            {!isOnline && (
              <div className="px-3 py-2 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
                Global search requires an active internet connection. Use Band Signals or Offline Clips while offline.
              </div>
            )}

            <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search live stations by name, city, state, language, or genre (e.g. Mumbai, Delhi, BBC, Jazz)"
                  className="w-full h-10 pl-9 pr-3 bg-[#07090E] border border-slate-800 rounded text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <button
                type="submit"
                disabled={isSearching || !query.trim() || !isOnline}
                className="h-10 px-5 rounded bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
              >
                {isSearching ? 'Searching...' : 'Search Signals'}
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 mr-1">Quick signals:</span>
              {QUICK_SEARCH_QUERIES.map((item) => (
                <button
                  key={item.query}
                  type="button"
                  disabled={!isOnline}
                  onClick={() => {
                    setQuery(item.query);
                    onRunGlobalSearch(item.query);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded bg-[#07090E] border border-slate-800 text-slate-300 hover:border-cyan-500/60 hover:text-cyan-300 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                >
                  {item.label}
                </button>
              ))}
            </div>

            {searchError && <p className="text-sm text-rose-400">{searchError}</p>}

            {searchResults.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-400">
                    Found {searchResults.length} live transmitters
                  </span>
                  <button
                    type="button"
                    onClick={onLoadSearchResultsToBand}
                    className="px-3 py-1.5 text-xs font-medium rounded bg-slate-800 text-cyan-300 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    Map All to Current Band
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {searchResults.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectStation(s)}
                      className="text-left p-3 rounded bg-[#07090E] border border-slate-800 hover:border-cyan-500/60 transition-colors space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-cyan-400 tabular-nums">
                          {formatFrequency(s.frequency, band)} {band.unit}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {s.bitrate} kbps {s.codec}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-slate-100 truncate">
                        {s.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {s.country} <span aria-hidden="true">·</span> {s.state} <span aria-hidden="true">·</span> {s.category}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'presets' && (
          <div>
            {presets.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <Bookmark className="w-5 h-5 text-slate-500 mx-auto" aria-hidden="true" />
                <p className="text-sm text-slate-300">No saved signal presets yet.</p>
                <p className="text-xs text-slate-400">
                  Tune into any live station and click Save to pin its frequency here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {presets.map((preset) => (
                  <div
                    key={preset.id}
                    className="flex items-center justify-between gap-3 p-3 rounded bg-[#07090E] border border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPreset(preset)}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="font-mono text-xs font-semibold text-cyan-400 tabular-nums">
                        {preset.frequency.toFixed(preset.unit === 'kHz' ? 0 : 2)} {preset.unit}{' '}
                        <span className="text-slate-500" aria-hidden="true">·</span>{' '}
                        <span className="text-slate-400 uppercase">{preset.band}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-100 truncate">
                        {preset.name}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{preset.country}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePreset(preset.id)}
                      aria-label={`Remove ${preset.name}`}
                      className="h-8 w-8 flex items-center justify-center rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800/60 transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'clips' && (
          <div>
            {offlineClips.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <p className="text-sm text-slate-300">No offline radio recordings saved yet.</p>
                <p className="text-xs text-slate-400">
                  Turn the receiver on and click Rec in the left console to capture any broadcast for offline playback.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {offlineClips.map((clip) => {
                  const isPlaying = playingClipId === clip.id;
                  return (
                    <div
                      key={clip.id}
                      className={`p-3 rounded border flex items-center justify-between gap-3 ${
                        isPlaying
                          ? 'bg-cyan-500/10 border-cyan-500/50'
                          : 'bg-[#07090E] border-slate-800'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-xs text-cyan-400 tabular-nums">
                          {clip.frequency.toFixed(clip.unit === 'kHz' ? 0 : 2)} {clip.unit}{' '}
                          <span aria-hidden="true">·</span> {clip.durationSec}s
                        </div>
                        <div className="text-sm font-medium text-slate-100 truncate">
                          {clip.stationName}
                        </div>
                        <div className="text-xs text-slate-400">
                          {new Date(clip.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => (isPlaying ? onStopClip() : onPlayClip(clip))}
                          aria-label={isPlaying ? `Stop ${clip.stationName}` : `Play ${clip.stationName}`}
                          className="h-8 w-8 flex items-center justify-center rounded bg-slate-800 text-cyan-300 hover:bg-slate-700 transition-colors"
                        >
                          {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadClip(clip)}
                          aria-label={`Download ${clip.stationName}`}
                          className="h-8 w-8 flex items-center justify-center rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-800/60 transition-colors"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteClip(clip.id)}
                          aria-label={`Delete ${clip.stationName}`}
                          className="h-8 w-8 flex items-center justify-center rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800/60 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'guide' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300 leading-relaxed">
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Zoom & Left-Right Scale
              </h3>
              <p className="text-xs text-slate-400">
                Use the Zoom In/Out buttons or mouse wheel on the RF spectrum or frequency scale to
                inspect individual carriers. Pan left and right with the arrow controls or by dragging
                the spectrum canvas.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Country, State & Category Popup
              </h3>
              <p className="text-xs text-slate-400">
                Click All Channels in the top bar or console to browse stations organized by Country,
                State, and Category in one popup and tune instantaneously.
              </p>
            </div>
            <div className="space-y-1.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Offline Recovery & Settings
              </h3>
              <p className="text-xs text-slate-400">
                Open Settings to configure WFM/AM/HF demodulation, squelch gate, auto-reconnect, and
                offline band caching. Use Rec to capture broadcasts for offline playback.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

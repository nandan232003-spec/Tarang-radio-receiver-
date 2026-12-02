import { useMemo, useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import type { BandConfig, BandId, RadioStation } from '../types/radio';
import { BANDS, BAND_ORDER, formatFrequency } from '../utils/bands';

interface BandSignalsPageProps {
  band: BandConfig;
  stations: RadioStation[];
  lockedStationId: string | null;
  isLoadingStations: boolean;
  isUsingOfflineCache: boolean;
  isOnline: boolean;
  stationsError: string | null;
  onSelectBand: (bandId: BandId) => void;
  onRefreshBand: () => void;
  onSelectStation: (station: RadioStation) => void;
  onBackToTuner: () => void;
}

export function BandSignalsPage({
  band,
  stations,
  lockedStationId,
  isLoadingStations,
  isUsingOfflineCache,
  isOnline,
  stationsError,
  onSelectBand,
  onRefreshBand,
  onSelectStation,
  onBackToTuner,
}: BandSignalsPageProps) {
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

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-100">
            Band Signals Directory
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Active carrier frequencies on {band.label} ({band.minFreq}–{band.maxFreq} {band.unit}).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefreshBand}
            disabled={isLoadingStations || !isOnline}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded bg-[#0B0E17] border border-slate-800 text-slate-300 hover:text-cyan-300 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoadingStations ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isUsingOfflineCache ? 'Cached Band' : 'Refresh Band'}</span>
          </button>

          <button
            type="button"
            onClick={onBackToTuner}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-cyan-500 text-slate-950 text-xs font-semibold hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Tuner</span>
          </button>
        </div>
      </div>

      {/* Band Selector Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {BAND_ORDER.map((id) => {
          const b = BANDS[id];
          const active = b.id === band.id;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => {
                setCountryFilter('ALL');
                setStateFilter('ALL');
                onSelectBand(b.id);
              }}
              className={`p-3 rounded border text-left transition-colors ${
                active
                  ? 'bg-cyan-500/15 border-cyan-500/60 text-cyan-300'
                  : 'bg-[#0B0E17] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-slate-100'
              }`}
            >
              <div className="text-xs font-semibold">{b.label}</div>
              <div className="font-mono text-[11px] text-slate-400 mt-0.5 tabular-nums">
                {b.minFreq}–{b.maxFreq} {b.unit}
              </div>
            </button>
          );
        })}
      </div>

      {/* Directory Card */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-4 sm:p-5 space-y-4">
        {isUsingOfflineCache && (
          <div className="px-3 py-2 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
            Loaded saved offline band directory. Live broadcasts automatically resume when your connection returns.
          </div>
        )}

        {stations.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 pb-3 border-b border-slate-800/80 text-xs">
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
          <div className="py-12 text-center text-sm text-slate-400">
            Scanning active transmitters across {band.label}...
          </div>
        ) : stationsError && stations.length === 0 ? (
          <div className="py-10 text-center space-y-2">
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
          <div className="py-12 text-center text-sm text-slate-400">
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
      </section>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { ArrowLeft, Play, Search } from 'lucide-react';
import type { BandConfig, RadioStation } from '../types/radio';
import { formatFrequency } from '../utils/bands';

interface AllChannelsPageProps {
  band: BandConfig;
  stations: RadioStation[];
  lockedStationId: string | null;
  isOnline: boolean;
  onSelectStation: (station: RadioStation) => void;
  onLoadCountryStations: (countryCode: string) => Promise<void>;
  onBackToTuner: () => void;
}

const COUNTRY_QUICK_LOADS = [
  { code: 'IN', label: 'India' },
  { code: 'US', label: 'United States' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'FR', label: 'France' },
  { code: 'DE', label: 'Germany' },
  { code: 'JP', label: 'Japan' },
];

export function AllChannelsPage({
  band,
  stations,
  lockedStationId,
  isOnline,
  onSelectStation,
  onLoadCountryStations,
  onBackToTuner,
}: AllChannelsPageProps) {
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(null);
  const [selectedState, setSelectedState] = useState<string>('ALL');
  const [filterText, setFilterText] = useState<string>('');
  const [isLoadingCountry, setIsLoadingCountry] = useState<boolean>(false);

  const countryOptions = useMemo(() => {
    const map = new Map<string, { name: string; code: string; count: number }>();
    for (const s of stations) {
      const code = (s.countryCode || '').toUpperCase();
      const key = s.country;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { name: s.country, code, count: 1 });
      }
    }

    const list = Array.from(map.values()).sort((a, b) => b.count - a.count);

    for (const quick of COUNTRY_QUICK_LOADS) {
      const alreadyPresent = list.some(
        (c) =>
          c.code === quick.code ||
          c.name.toLowerCase() === quick.label.toLowerCase()
      );
      if (!alreadyPresent) {
        list.push({ name: quick.label, code: quick.code, count: 0 });
      }
    }

    return list;
  }, [stations]);

  const matchesCountry = (s: RadioStation) => {
    if (selectedCountry === 'ALL') return true;
    if (s.country === selectedCountry) return true;
    if (selectedCountryCode && s.countryCode?.toUpperCase() === selectedCountryCode) {
      return true;
    }
    return false;
  };

  const states = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of stations) {
      if (!matchesCountry(s)) continue;
      const st = s.state || 'General';
      counts.set(st, (counts.get(st) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));
  }, [stations, selectedCountry, selectedCountryCode]);

  const filteredStations = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return stations.filter((s) => {
      if (!matchesCountry(s)) return false;
      if (selectedState !== 'ALL' && (s.state || 'General') !== selectedState) return false;
      if (q) {
        const hay = `${s.name} ${s.country} ${s.state} ${s.language} ${s.frequency}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [stations, selectedCountry, selectedCountryCode, selectedState, filterText]);

  const handleSelectCountry = async (c: { name: string; code: string; count: number }) => {
    if (c.count === 0 && c.code && isOnline) {
      setIsLoadingCountry(true);
      try {
        await onLoadCountryStations(c.code);
        setSelectedCountry(c.name);
        setSelectedCountryCode(c.code);
        setSelectedState('ALL');
      } finally {
        setIsLoadingCountry(false);
      }
      return;
    }

    setSelectedCountry(c.name);
    setSelectedCountryCode(c.code || null);
    setSelectedState('ALL');
  };

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-100">
            All Channels by Country & State
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {filteredStations.length} of {stations.length} channels on {band.label}. Click any channel to tune.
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

      {/* Filter Card */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter by channel name, state, language, or frequency..."
              className="w-full h-10 pl-9 pr-3 bg-[#07090E] border border-slate-800 rounded text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Country Filter Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 shrink-0 w-16">
            Country
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedCountry('ALL');
              setSelectedCountryCode(null);
              setSelectedState('ALL');
            }}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              selectedCountry === 'ALL'
                ? 'bg-cyan-500 text-slate-950 font-semibold'
                : 'bg-[#07090E] border border-slate-800 text-slate-300 hover:text-slate-100'
            }`}
          >
            All ({stations.length})
          </button>
          {countryOptions.map((c) => {
            const isSelected =
              selectedCountry === c.name ||
              (selectedCountryCode !== null && c.code === selectedCountryCode);
            return (
              <button
                key={c.name}
                type="button"
                disabled={isLoadingCountry || (c.count === 0 && !isOnline)}
                onClick={() => handleSelectCountry(c)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
                  isSelected
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'bg-[#07090E] border border-slate-800 text-slate-300 hover:text-slate-100'
                }`}
              >
                {c.count > 0 ? `${c.name} (${c.count})` : c.name}
              </button>
            );
          })}
        </div>

        {/* State Filter Row */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          <span className="text-[11px] uppercase tracking-wider text-slate-400 shrink-0 w-16">
            State
          </span>
          <button
            type="button"
            onClick={() => setSelectedState('ALL')}
            className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
              selectedState === 'ALL'
                ? 'bg-slate-700 text-cyan-300'
                : 'bg-[#07090E] border border-slate-800 text-slate-300 hover:text-slate-100'
            }`}
          >
            All States
          </button>
          {states.map((st) => (
            <button
              key={st.name}
              type="button"
              onClick={() => setSelectedState(st.name)}
              className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                selectedState === st.name
                  ? 'bg-slate-700 text-cyan-300'
                  : 'bg-[#07090E] border border-slate-800 text-slate-300 hover:text-slate-100'
              }`}
            >
              {st.name} ({st.count})
            </button>
          ))}
        </div>
      </section>

      {/* Channels List */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-4 sm:p-5">
        {isLoadingCountry ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Loading live transmitters for selected country...
          </div>
        ) : filteredStations.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-sm text-slate-300">No channels match these filters.</p>
            <button
              type="button"
              onClick={() => {
                setSelectedCountry('ALL');
                setSelectedCountryCode(null);
                setSelectedState('ALL');
                setFilterText('');
              }}
              className="px-3 py-1.5 text-xs font-medium rounded bg-slate-800 text-cyan-300 hover:bg-slate-700"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredStations.map((station) => {
              const isPlaying = lockedStationId === station.id;
              return (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => onSelectStation(station)}
                  className={`text-left p-3 rounded border transition-colors flex flex-col justify-between gap-1.5 ${
                    isPlaying
                      ? 'bg-cyan-500/15 border-cyan-500/60'
                      : 'bg-[#07090E] border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums">
                      {formatFrequency(station.frequency, band)} {band.unit}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                      {isPlaying ? (
                        <span className="text-emerald-400 font-medium">● Tuned</span>
                      ) : (
                        <>
                          <Play className="w-3 h-3 text-cyan-400" aria-hidden="true" />
                          <span>Tune</span>
                        </>
                      )}
                    </span>
                  </div>

                  <div className="text-sm font-medium text-slate-100 truncate w-full">
                    {station.name}
                  </div>

                  <div className="text-xs text-slate-400 truncate w-full">
                    {station.country} <span aria-hidden="true">·</span> {station.state}{' '}
                    <span aria-hidden="true">·</span> {station.language}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

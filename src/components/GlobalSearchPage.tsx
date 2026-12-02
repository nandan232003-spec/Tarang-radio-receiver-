import React, { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { BandConfig, RadioStation } from '../types/radio';
import { formatFrequency } from '../utils/bands';

interface GlobalSearchPageProps {
  band: BandConfig;
  isOnline: boolean;
  searchResults: RadioStation[];
  isSearching: boolean;
  searchError: string | null;
  onRunGlobalSearch: (query: string) => void;
  onLoadSearchResultsToBand: () => void;
  onSelectStation: (station: RadioStation) => void;
  onBackToTuner: () => void;
}

const QUICK_SEARCH_QUERIES = [
  { label: 'India & Hindi', query: 'Hindi' },
  { label: 'All India Radio', query: 'All India' },
  { label: 'BBC World', query: 'BBC' },
  { label: 'Classical', query: 'Classical' },
  { label: 'Jazz', query: 'Jazz' },
  { label: 'Ambient', query: 'Ambient' },
];

export function GlobalSearchPage({
  band,
  isOnline,
  searchResults,
  isSearching,
  searchError,
  onRunGlobalSearch,
  onLoadSearchResultsToBand,
  onSelectStation,
  onBackToTuner,
}: GlobalSearchPageProps) {
  const [query, setQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      onRunGlobalSearch(query.trim());
    }
  };

  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-100">
            Global Signal Search
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Search live public broadcasters worldwide by station name, country, state, language, or genre.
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

      {/* Search Console */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-4 sm:p-5 space-y-4">
        {!isOnline && (
          <div className="px-3 py-2 rounded bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300">
            Global search requires an active internet connection. Use Band Signals or Offline Vault while offline.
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

        {searchResults.length > 0 ? (
          <div className="space-y-3 pt-2 border-t border-slate-800">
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
                    {s.country} <span aria-hidden="true">·</span> {s.state}{' '}
                    <span aria-hidden="true">·</span> {s.category}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          !isSearching &&
          !searchError && (
            <div className="py-10 text-center text-xs text-slate-400 border-t border-slate-800">
              Enter a search term or pick a quick signal above to scan live worldwide broadcasts.
            </div>
          )
        )}
      </section>
    </div>
  );
}

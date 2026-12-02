import { ArrowLeft, Bookmark, Trash2 } from 'lucide-react';
import type { SavedPreset } from '../types/radio';

interface PresetsPageProps {
  presets: SavedPreset[];
  onSelectPreset: (preset: SavedPreset) => void;
  onRemovePreset: (id: string) => void;
  onBackToTuner: () => void;
}

export function PresetsPage({
  presets,
  onSelectPreset,
  onRemovePreset,
  onBackToTuner,
}: PresetsPageProps) {
  return (
    <div className="max-w-5xl mx-auto w-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-slate-100">
            Saved Signal Presets
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            {presets.length} pinned station{presets.length === 1 ? '' : 's'} saved across all frequency bands.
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

      {/* Presets Grid */}
      <section className="bg-[#0B0E17] border border-slate-800 rounded p-4 sm:p-5">
        {presets.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <Bookmark className="w-5 h-5 text-slate-500 mx-auto" aria-hidden="true" />
            <p className="text-sm text-slate-300">No saved signal presets yet.</p>
            <p className="text-xs text-slate-400">
              Tune into any live station on the Tuner and click Save to pin its frequency here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {presets.map((preset) => (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded bg-[#07090E] border border-slate-800 hover:border-slate-700 transition-colors"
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
      </section>
    </div>
  );
}

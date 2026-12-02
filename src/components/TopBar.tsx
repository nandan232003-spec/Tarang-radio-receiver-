import { Radio, Search } from 'lucide-react';

export type ActivePage =
  | 'tuner'
  | 'spectrum'
  | 'channels'
  | 'signals'
  | 'search'
  | 'presets'
  | 'vault'
  | 'settings';

interface TopBarProps {
  activePage: ActivePage;
  onSelectPage: (page: ActivePage) => void;
  isScanning: boolean;
  onToggleScan: () => void;
}

const NAV_ITEMS: { id: ActivePage; label: string }[] = [
  { id: 'tuner', label: 'Tuner' },
  { id: 'spectrum', label: 'RF Spectrum' },
  { id: 'channels', label: 'All Channels' },
  { id: 'signals', label: 'Band Signals' },
  { id: 'settings', label: 'Settings' },
];

export function TopBar({
  activePage,
  onSelectPage,
  isScanning,
  onToggleScan,
}: TopBarProps) {
  return (
    <header className="w-full border-b border-slate-800 bg-[#07090E]/95 px-4 sm:px-6 h-14 flex items-center justify-between gap-6 sticky top-0 z-30">
      {/* Zone 1: Single-line Brand Wordmark */}
      <button
        type="button"
        onClick={() => onSelectPage('tuner')}
        className="flex items-center gap-2.5 text-base sm:text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 rounded"
      >
        <Radio className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
        <span>Tarang Receiver</span>
      </button>

      {/* Zone 2: Dedicated page navigation links */}
      <nav
        aria-label="Receiver navigation"
        className="flex items-center gap-4 sm:gap-5 text-xs sm:text-sm font-medium text-slate-400 overflow-x-auto"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectPage(item.id)}
              className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${
                isActive
                  ? 'text-slate-100 border-cyan-400'
                  : 'text-slate-400 border-transparent hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onToggleScan}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            isScanning
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
          }`}
        >
          <Search className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{isScanning ? 'Stop Scan' : 'Auto Scan'}</span>
        </button>
      </div>
    </header>
  );
}

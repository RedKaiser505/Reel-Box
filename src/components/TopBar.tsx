import { Plus } from 'lucide-react';
import type { AppView } from '../types/trends';

interface TopBarProps {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  onOpenAddTrend: (presetUpcoming?: boolean) => void;
  savedCount: number;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'Timeline' },
  { id: 'feed', label: 'Feed' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'saved', label: 'Saved Lists' },
];

export function TopBar({
  activeView,
  onChangeView,
  onOpenAddTrend,
  savedCount,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#09090D]/88 backdrop-blur-md border-b border-[#242434]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangeView('home')}
          className="font-display text-[19px] font-bold tracking-[-0.03em] text-[#F5F5F7] hover:text-[#FF2E7E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] rounded"
        >
          Reels Vault
        </button>

        {/* Zone 2: 4 Clean Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A1A1B5]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF] rounded ${
                  isActive
                    ? 'text-[#F5F5F7] font-semibold'
                    : 'text-[#A1A1B5] hover:text-[#F5F5F7]'
                }`}
              >
                {item.label}
                {item.id === 'saved' && savedCount > 0 && (
                  <span className="ml-1.5 font-mono text-[11px] tabular-nums text-[#7C7C96]">
                    {savedCount}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] rgb-hairline shadow-[0_0_10px_rgba(255,46,126,0.75)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onOpenAddTrend(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13px] font-semibold text-white bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] hover:brightness-110 transition-all rounded-lg whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_18px_-4px_rgba(255,46,126,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00E5FF]"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add Trend
          </button>
        </div>
      </div>

      {/* Compact single-line mobile nav row */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-[#242434] px-2 h-10 bg-[#09090D] overflow-x-auto no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`px-2 py-1 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#FF2E7E] font-semibold'
                  : 'text-[#A1A1B5] hover:text-[#F5F5F7]'
              }`}
            >
              {item.label}
              {item.id === 'saved' && savedCount > 0 ? ` (${savedCount})` : ''}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

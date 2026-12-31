import { ExternalLink, RefreshCw } from 'lucide-react';
import type { SuggestionMatch, TrendEntry } from '../types/trends';
import { buildInstagramHashtagUrl, formatPeakDate } from '../utils/revisitAndSuggestions';

interface SuggestionsRailProps {
  title: string;
  subtitle: string;
  suggestions: SuggestionMatch[];
  onSelectTrend: (trend: TrendEntry) => void;
  onRefresh?: () => void;
}

export function SuggestionsRail({
  title,
  subtitle,
  suggestions,
  onSelectTrend,
  onRefresh,
}: SuggestionsRailProps) {
  if (suggestions.length === 0) return null;

  return (
    <section aria-label={title} className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-[#F5F5F7]">
            {title}
          </h3>
          <p className="text-xs text-[#9A9AB2] mt-0.5">{subtitle}</p>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#00E5FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Refresh Picks
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {suggestions.map(({ trend, reason }) => {
          const isEnglish = trend.origin === 'english-adapted';
          return (
            <div
              key={trend.id}
              className="group bg-[#111118] border border-[#242434] neon-card-hover rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => onSelectTrend(trend)}
                className="text-left cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00E5FF] rounded"
              >
                <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
                  <span className={isEnglish ? 'text-[#00E5FF]' : trend.tier === 'peak' ? 'text-[#FF2E7E]' : 'text-[#A855F7]'}>
                    {isEnglish ? 'Global' : trend.tier === 'peak' ? 'Peak' : 'Wave'}
                  </span>
                  <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                  <span className="text-[#9A9AB2]">{formatPeakDate(trend.peakDate)}</span>
                </div>
                <p className="mt-1.5 font-display text-[15px] font-semibold text-[#F5F5F7] group-hover:text-[#FF2E7E] transition-colors line-clamp-1">
                  {trend.title}
                </p>
                <p className="mt-0.5 text-xs text-[#A1A1B5] line-clamp-1">
                  {trend.popularFace}
                </p>
                <p className="mt-2 text-[11px] text-[#7C7C96]">{reason}</p>
              </button>

              <div className="pt-2.5 border-t border-[#1E1E2C] flex items-center justify-between gap-2 text-xs">
                <a
                  href={buildInstagramHashtagUrl(trend.primaryHashtag)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#FF2E7E] hover:underline truncate"
                >
                  #{trend.primaryHashtag}
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
                <span className="font-mono text-[11px] tabular-nums text-[#7C7C96] shrink-0">
                  {trend.bpm} BPM
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

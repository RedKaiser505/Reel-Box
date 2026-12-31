import { Bookmark, ExternalLink, Heart, Image as ImageIcon } from 'lucide-react';
import type { TierFilter, TrendEntry } from '../types/trends';
import {
  buildGoogleImagesUrl,
  buildInstagramHashtagUrl,
  buildYouTubeSearchUrl,
  formatPeakDate,
} from '../utils/revisitAndSuggestions';

interface MoreWavesIndexProps {
  trends: TrendEntry[];
  tierFilter: TierFilter;
  favoriteIds: Set<string>;
  savedListTrendCounts: Map<string, number>;
  onTierFilterChange: (tier: TierFilter) => void;
  onSelectTrend: (trend: TrendEntry) => void;
  onToggleFavorite: (trendId: string) => void;
  onOpenSaveList: (trend: TrendEntry) => void;
}

const TIER_TABS: { id: TierFilter; label: string }[] = [
  { id: 'all', label: 'All Waves' },
  { id: 'peak', label: 'Peak Icons' },
  { id: 'smaller', label: 'Smaller Waves' },
  { id: 'english-adapted', label: 'English → India' },
];

export function MoreWavesIndex({
  trends,
  tierFilter,
  favoriteIds,
  savedListTrendCounts,
  onTierFilterChange,
  onSelectTrend,
  onToggleFavorite,
  onOpenSaveList,
}: MoreWavesIndexProps) {
  const filtered = trends.filter((t) => {
    if (tierFilter === 'peak') return t.tier === 'peak';
    if (tierFilter === 'smaller') return t.tier === 'smaller';
    if (tierFilter === 'english-adapted') return t.origin === 'english-adapted';
    return true;
  });

  const sorted = [...filtered].sort((a, b) => b.peakDate.localeCompare(a.peakDate));

  return (
    <section
      aria-label="Smaller waves, transitions, and English trends adapted in India"
      className="space-y-4"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#F5F5F7]">
            Full Wave Index &amp; Global Crossovers
          </h2>
          <p className="text-sm text-[#9A9AB2] mt-1">
            Smaller viral Indian hits, transitions, and English trends adapted in India — including <span className="text-[#00E5FF]">Nicole Kidman</span>, <span className="text-[#E4E4EE]">Pretty Little Baby</span>, and <span className="text-[#E4E4EE]">APT.</span>
          </p>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-[#111118] p-1 rounded-lg border border-[#242434] shrink-0">
          {TIER_TABS.map((tab) => {
            const active = tierFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTierFilterChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1D1D2B] text-[#F5F5F7] border border-[#00E5FF]/50 shadow-[0_0_12px_-4px_rgba(0,229,255,0.6)]'
                    : 'text-[#8E8EA8] hover:text-[#F5F5F7] border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-[#111118] border border-[#242434] rounded-xl overflow-hidden divide-y divide-[#1E1E2C]">
        {sorted.map((t) => {
          const isFav = favoriteIds.has(t.id);
          const listCount = savedListTrendCounts.get(t.id) ?? 0;
          const isEnglish = t.origin === 'english-adapted';
          const isPeak = t.tier === 'peak';
          const markColor = isEnglish ? '#00E5FF' : isPeak ? '#FF2E7E' : '#A855F7';
          const markText = isEnglish
            ? isPeak
              ? 'Peak · English → India'
              : 'English → India'
            : isPeak
              ? 'Peak Icon'
              : 'Smaller Wave';

          return (
            <div
              key={t.id}
              className="px-4 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-[#171722] transition-colors"
            >
              <button
                type="button"
                onClick={() => onSelectTrend(t)}
                className="text-left min-w-0 flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00E5FF] rounded"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-mono tabular-nums">
                  <span style={{ color: markColor }} className="font-medium">
                    {markText}
                  </span>
                  <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                  <span className="text-[#9A9AB2]">{formatPeakDate(t.peakDate)}</span>
                  <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                  <span className="text-[#7C7C96]">{t.category}</span>
                  <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                  <span className="text-[#7C7C96]">{t.bpm} BPM</span>
                  {t.viralClip && (
                    <>
                      <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                      <span className="text-[#C8C8DC]">
                        Clip {t.viralClip.startTime}–{t.viralClip.endTime} ({t.viralClip.label})
                      </span>
                    </>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <h3 className="font-display text-[15px] font-semibold text-[#F5F5F7]">
                    {t.title}
                  </h3>
                  <span className="text-xs text-[#9A9AB2]">
                    Face: <span className="text-[#D8D8EA]">{t.popularFace}</span>
                  </span>
                </div>

                {t.indiaAdaptationNote ? (
                  <p className="mt-1 text-xs text-[#8E8EA8] line-clamp-1">
                    India take: {t.indiaAdaptationNote}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[#8E8EA8] line-clamp-1">
                    {t.hookStyle} — {t.artist}
                  </p>
                )}
              </button>

              {/* Compact direct revisit links + save controls */}
              <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
                <a
                  href={buildInstagramHashtagUrl(t.primaryHashtag)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[#FF2E7E] hover:underline whitespace-nowrap"
                >
                  #{t.primaryHashtag}
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
                <a
                  href={buildGoogleImagesUrl(t.faceSearchQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={t.imageAlt}
                  className="inline-flex items-center gap-1 text-[#00E5FF] hover:underline whitespace-nowrap"
                >
                  <ImageIcon className="w-3 h-3" aria-hidden="true" />
                  Real Face
                </a>
                <a
                  href={buildYouTubeSearchUrl(t.revisitQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#A1A1B5] hover:text-white whitespace-nowrap"
                >
                  Shorts
                </a>

                <div className="flex items-center gap-0.5 pl-1 border-l border-[#242434]">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(t.id)}
                    aria-label={isFav ? 'Remove from favorites' : 'Favorite trend'}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      isFav
                        ? 'text-[#FF2E7E] bg-[#FF2E7E]/15'
                        : 'text-[#7C7C96] hover:text-white'
                    }`}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSaveList(t)}
                    aria-label="Save to list"
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      listCount > 0
                        ? 'text-[#00E5FF] bg-[#00E5FF]/15'
                        : 'text-[#7C7C96] hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${listCount > 0 ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

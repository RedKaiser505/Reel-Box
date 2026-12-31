import {
  Bookmark,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Search,
  X,
} from 'lucide-react';
import type { TrendCategory, TrendEntry } from '../types/trends';
import {
  buildGoogleImagesUrl,
  buildInstagramHashtagUrl,
  formatPeakDate,
} from '../utils/revisitAndSuggestions';
import { EditorialPoster } from './EditorialPoster';

interface FeedCardItem {
  id: string;
  trend: TrendEntry;
  title: string;
  caption: string;
  formatLabel: string;
  imageUrl?: string;
  imageAlt?: string;
  bpm: number;
  primaryHashtag: string;
}

interface DanceFeedProps {
  items: FeedCardItem[];
  heading?: string;
  subheading?: string;
  categoryFilter: TrendCategory | 'All' | 'Transition';
  searchQuery: string;
  selectedTrendId: string;
  focusedOnlyByTrend: boolean;
  favoriteIds: Set<string>;
  savedListTrendCounts: Map<string, number>;
  onCategoryChange: (cat: TrendCategory | 'All' | 'Transition') => void;
  onSearchChange: (q: string) => void;
  onClearTrendFocus: () => void;
  onResetAllFilters: () => void;
  onOpenLightbox: (trend: TrendEntry) => void;
  onToggleFavorite: (trendId: string) => void;
  onOpenSaveList: (trend: TrendEntry) => void;
  onFetchAndAdd?: (query: string) => void;
}

const CATEGORY_TABS: { id: TrendCategory | 'All' | 'Transition'; label: string }[] = [
  { id: 'All', label: 'All Peaks' },
  { id: 'Dance', label: 'Dance' },
  { id: 'Glam & Fashion', label: 'Glam' },
  { id: 'Transition', label: 'Transitions' },
  { id: 'Folk Fusion', label: 'Folk Fusion' },
];

export function DanceFeed({
  items,
  heading = 'Peak Dance, Glam & Transitions',
  subheading = 'Female-led viral peaks — hover for the RGB edge, tap any frame for the real face lookup, beat preview, and Instagram hashtag.',
  categoryFilter,
  searchQuery,
  focusedOnlyByTrend,
  favoriteIds,
  savedListTrendCounts,
  onCategoryChange,
  onSearchChange,
  onClearTrendFocus,
  onResetAllFilters,
  onOpenLightbox,
  onToggleFavorite,
  onOpenSaveList,
  onFetchAndAdd,
}: DanceFeedProps) {
  return (
    <section aria-label="Curated peak dance, glam, and transitions feed" className="space-y-5">
      {/* Header + search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#F5F5F7]">
            {heading}
          </h2>
          <p className="text-sm text-[#9A9AB2] mt-1">{subheading}</p>
        </div>

        <div className="relative w-full md:w-[280px] shrink-0">
          <Search
            className="w-4 h-4 text-[#7C7C96] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search trend, face, or #tag…"
            aria-label="Search trends, artists, or hashtags"
            className="w-full h-10 pl-9 pr-8 text-sm bg-[#111118] border border-[#242434] rounded-lg text-[#F5F5F7] placeholder:text-[#6E6E88] focus:outline-none focus:border-[#00E5FF] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7C7C96] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#242434] pb-3">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {CATEGORY_TABS.map((tab) => {
            const active = categoryFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onCategoryChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] text-white shadow-[0_0_14px_-4px_rgba(255,46,126,0.75)]'
                    : 'text-[#9A9AB2] hover:text-[#F5F5F7] hover:bg-[#171722]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3 text-xs text-[#7C7C96] shrink-0">
          {focusedOnlyByTrend && (
            <button
              type="button"
              onClick={onClearTrendFocus}
              className="text-[#00E5FF] font-medium hover:underline cursor-pointer whitespace-nowrap"
            >
              Show All Peaks
            </button>
          )}
          <span className="font-mono tabular-nums whitespace-nowrap">
            {items.length} {items.length === 1 ? 'reel' : 'reels'}
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-[#111118] border border-[#242434] rounded-xl px-6 py-12 text-center">
          <p className="font-display text-lg font-semibold text-[#F5F5F7]">
            No matching peaks found
          </p>
          <p className="mt-1.5 text-sm text-[#9A9AB2] max-w-md mx-auto">
            Try clearing your search or checking the full wave index below for smaller hits and English crossovers.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {onFetchAndAdd && searchQuery.trim().length >= 2 && (
              <button
                type="button"
                onClick={() => onFetchAndAdd(searchQuery.trim())}
                className="px-4 py-2 text-xs font-semibold text-[#09090D] bg-[#00E5FF] hover:brightness-110 rounded-lg cursor-pointer"
              >
                Fetch &amp; Add “{searchQuery.trim()}”
              </button>
            )}
            <button
              type="button"
              onClick={onResetAllFilters}
              className="px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] rounded-lg cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((item) => {
            const isFav = favoriteIds.has(item.trend.id);
            const listCount = savedListTrendCounts.get(item.trend.id) ?? 0;

            return (
              <article
                key={item.id}
                className="group bg-[#111118] border border-[#242434] rounded-xl overflow-hidden flex flex-col neon-card-hover"
              >
                <button
                  type="button"
                  onClick={() => onOpenLightbox(item.trend)}
                  className="text-left block w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#00E5FF]"
                >
                  <EditorialPoster
                    imageUrl={item.imageUrl}
                    imageAlt={item.imageAlt ?? item.trend.imageAlt}
                    popularFace={item.trend.popularFace}
                    title={item.title}
                    subtitle={item.trend.artist}
                    yearOrDate={formatPeakDate(item.trend.peakDate)}
                    bpm={item.bpm}
                    palette={item.trend.posterPalette}
                    aspectClass="aspect-[3/4]"
                    showCaptionOverlay={Boolean(item.imageUrl)}
                    isEnglishAdapted={item.trend.origin === 'english-adapted'}
                  />
                </button>

                <div className="px-4 py-3 flex items-center justify-between gap-2 bg-[#111118] border-t border-[#1D1D2B]">
                  <div className="min-w-0 flex items-center gap-3">
                    <a
                      href={buildInstagramHashtagUrl(item.primaryHashtag)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#FF2E7E] hover:underline truncate"
                    >
                      #{item.primaryHashtag}
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                    <a
                      href={buildGoogleImagesUrl(item.trend.faceSearchQuery)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={item.trend.imageAlt}
                      className="inline-flex items-center gap-1 text-[11px] text-[#00E5FF] hover:underline whitespace-nowrap shrink-0"
                    >
                      <ImageIcon className="w-3 h-3" aria-hidden="true" />
                      Face
                    </a>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(item.trend.id)}
                      aria-label={isFav ? 'Remove from favorites' : 'Save to favorites'}
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        isFav
                          ? 'text-[#FF2E7E] bg-[#FF2E7E]/15'
                          : 'text-[#7C7C96] hover:text-white'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSaveList(item.trend)}
                      aria-label="Add to custom list"
                      className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                        listCount > 0
                          ? 'text-[#00E5FF] bg-[#00E5FF]/15'
                          : 'text-[#7C7C96] hover:text-white'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${listCount > 0 ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

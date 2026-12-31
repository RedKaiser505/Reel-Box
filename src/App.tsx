import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddTrendModal } from './components/AddTrendModal';
import { AnalyticsView } from './components/AnalyticsView';
import { DanceFeed } from './components/DanceFeed';
import { MoreWavesIndex } from './components/MoreWavesIndex';
import { ReelLightbox } from './components/ReelLightbox';
import { SavedListsView } from './components/SavedListsView';
import { SaveToListModal } from './components/SaveToListModal';
import { SuggestionsRail } from './components/SuggestionsRail';
import { TimelineGraph } from './components/TimelineGraph';
import { TopBar } from './components/TopBar';
import { TrendSpotlight } from './components/TrendSpotlight';
import { SEED_REELS, SEED_TRENDS } from './data/seedTrends';
import type {
  AppView,
  EraFilter,
  PersistedState,
  SavedList,
  TierFilter,
  TrendCategory,
  TrendEntry,
} from './types/trends';
import { beatPreview } from './utils/beatAudio';
import {
  getRediscoverSuggestions,
  getRelatedSuggestions,
} from './utils/revisitAndSuggestions';
import { loadPersistedState, savePersistedState } from './utils/storage';

export default function App() {
  const [persisted, setPersisted] = useState<PersistedState>(() =>
    loadPersistedState()
  );

  const [activeView, setActiveView] = useState<AppView>('home');
  const [selectedTrendId, setSelectedTrendId] = useState<string>('kacha-badam');
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [tierFilter, setTierFilter] = useState<TierFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<TrendCategory | 'All' | 'Transition'>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [focusedOnlyByTrend, setFocusedOnlyByTrend] = useState<boolean>(false);

  const [lightboxTrendId, setLightboxTrendId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState<boolean>(false);
  const [addModalUpcomingDefault, setAddModalUpcomingDefault] = useState<boolean>(false);
  const [addModalInitialQuery, setAddModalInitialQuery] = useState<string>('');
  const [saveListTarget, setSaveListTarget] = useState<TrendEntry | null>(null);

  const [playingBeatId, setPlayingBeatId] = useState<string | null>(null);
  const [suggestionSeed, setSuggestionSeed] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  useEffect(() => {
    return () => {
      beatPreview.stop();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.clearTimeout((showToast as unknown as { t?: number }).t);
    (showToast as unknown as { t?: number }).t = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  const allTrends = useMemo<TrendEntry[]>(
    () => [...SEED_TRENDS, ...persisted.userTrends],
    [persisted.userTrends]
  );

  const selectedTrend = useMemo(
    () => allTrends.find((t) => t.id === selectedTrendId) ?? allTrends[0],
    [allTrends, selectedTrendId]
  );

  const lightboxTrend = useMemo(
    () => (lightboxTrendId ? allTrends.find((t) => t.id === lightboxTrendId) ?? null : null),
    [allTrends, lightboxTrendId]
  );

  const favoriteSet = useMemo(
    () => new Set(persisted.favoriteTrendIds),
    [persisted.favoriteTrendIds]
  );

  const savedListTrendCounts = useMemo(() => {
    const map = new Map<string, number>();
    persisted.savedLists.forEach((list) => {
      list.trendIds.forEach((id) => {
        map.set(id, (map.get(id) ?? 0) + 1);
      });
    });
    return map;
  }, [persisted.savedLists]);

  const markVisited = useCallback((trendId: string) => {
    setPersisted((prev) => {
      if (prev.visitedTrendIds.includes(trendId)) return prev;
      return {
        ...prev,
        visitedTrendIds: [trendId, ...prev.visitedTrendIds].slice(0, 40),
      };
    });
  }, []);

  const handleSelectTrend = useCallback(
    (trend: TrendEntry, options?: { openLightbox?: boolean; focusFeed?: boolean }) => {
      setSelectedTrendId(trend.id);
      markVisited(trend.id);
      if (options?.focusFeed) setFocusedOnlyByTrend(true);
      if (options?.openLightbox) setLightboxTrendId(trend.id);
    },
    [markVisited]
  );

  const handleToggleFavorite = useCallback(
    (trendId: string) => {
      setPersisted((prev) => {
        const exists = prev.favoriteTrendIds.includes(trendId);
        showToast(exists ? 'Removed from favorites' : 'Saved to favorites');
        return {
          ...prev,
          favoriteTrendIds: exists
            ? prev.favoriteTrendIds.filter((id) => id !== trendId)
            : [trendId, ...prev.favoriteTrendIds],
        };
      });
    },
    [showToast]
  );

  const handleToggleTrendInList = useCallback(
    (listId: string, trendId: string) => {
      setPersisted((prev) => ({
        ...prev,
        savedLists: prev.savedLists.map((list) => {
          if (list.id !== listId) return list;
          const exists = list.trendIds.includes(trendId);
          showToast(exists ? `Removed from ${list.name}` : `Added to ${list.name}`);
          return {
            ...list,
            trendIds: exists
              ? list.trendIds.filter((id) => id !== trendId)
              : [trendId, ...list.trendIds],
          };
        }),
      }));
    },
    [showToast]
  );

  const handleCreateList = useCallback(
    (name: string, description: string, initialTrendId?: string) => {
      const newList: SavedList = {
        id: `list-${Date.now()}`,
        name,
        description,
        trendIds: initialTrendId ? [initialTrendId] : [],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setPersisted((prev) => ({
        ...prev,
        savedLists: [newList, ...prev.savedLists],
      }));
      showToast(`Created "${name}"`);
    },
    [showToast]
  );

  const handleRenameList = useCallback(
    (listId: string, name: string) => {
      setPersisted((prev) => ({
        ...prev,
        savedLists: prev.savedLists.map((l) => (l.id === listId ? { ...l, name } : l)),
      }));
      showToast('List renamed');
    },
    [showToast]
  );

  const handleDeleteList = useCallback(
    (listId: string) => {
      setPersisted((prev) => ({
        ...prev,
        savedLists: prev.savedLists.filter((l) => l.id !== listId),
      }));
      showToast('List deleted');
    },
    [showToast]
  );

  const handleAddTrend = useCallback(
    (trend: TrendEntry) => {
      setPersisted((prev) => ({
        ...prev,
        userTrends: [...prev.userTrends, trend],
        visitedTrendIds: [trend.id, ...prev.visitedTrendIds],
      }));
      setSelectedTrendId(trend.id);
      if (trend.status === 'upcoming') setEraFilter('all');
      setActiveView('home');
      showToast(
        trend.status === 'upcoming'
          ? `Logged "${trend.title}" to Upcoming Horizon`
          : `Added "${trend.title}" to archive`
      );
    },
    [showToast]
  );

  const handleDeleteUserTrend = useCallback(
    (trendId: string) => {
      setPersisted((prev) => ({
        ...prev,
        userTrends: prev.userTrends.filter((t) => t.id !== trendId),
        favoriteTrendIds: prev.favoriteTrendIds.filter((id) => id !== trendId),
        savedLists: prev.savedLists.map((list) => ({
          ...list,
          trendIds: list.trendIds.filter((id) => id !== trendId),
        })),
      }));
      if (selectedTrendId === trendId) setSelectedTrendId('kacha-badam');
      if (lightboxTrendId === trendId) setLightboxTrendId(null);
      showToast('Custom entry deleted');
    },
    [lightboxTrendId, selectedTrendId, showToast]
  );

  const handleToggleBeat = useCallback(
    (trend: TrendEntry) => {
      if (playingBeatId === trend.id) {
        beatPreview.stop();
        setPlayingBeatId(null);
      } else {
        beatPreview.start(trend.id, trend.bpm, () => setPlayingBeatId(null));
        setPlayingBeatId(trend.id);
      }
    },
    [playingBeatId]
  );

  const handleCopyText = useCallback(
    (text: string, label: string) => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(
          () => showToast(label),
          () => showToast('Copy unavailable in this browser')
        );
      } else {
        showToast('Copy unavailable in this browser');
      }
    },
    [showToast]
  );

  // Photo-first peak showcase items only (9 unique portraits — zero giant empty text cards)
  const feedItems = useMemo(() => {
    const trendById = new Map(allTrends.map((t) => [t.id, t]));
    return SEED_REELS.map((reel) => {
      const trend = trendById.get(reel.trendId);
      if (!trend) return null;
      return {
        id: reel.id,
        trend,
        title: reel.title,
        caption: reel.caption,
        formatLabel: reel.format,
        imageUrl: reel.imageUrl ?? trend.imageUrl,
        imageAlt: reel.imageAlt ?? trend.imageAlt,
        bpm: reel.bpm,
        primaryHashtag: reel.primaryHashtag,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [allTrends]);

  const filteredFeedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase().replace(/^#/, '');

    return feedItems.filter((item) => {
      const t = item.trend;
      if (focusedOnlyByTrend && t.id !== selectedTrendId) return false;

      if (eraFilter !== 'all') {
        if (eraFilter === '2020-2021' && !(t.status === 'archived' && t.year <= 2021)) return false;
        if (eraFilter === '2022' && t.year !== 2022) return false;
        if (eraFilter === '2023' && t.year !== 2023) return false;
        if (eraFilter === '2024' && t.year !== 2024) return false;
        if (eraFilter === '2025-2026' && !(t.status === 'archived' && t.year >= 2025)) return false;
        if (eraFilter === 'upcoming' && t.status !== 'upcoming') return false;
      }

      if (categoryFilter === 'Transition') {
        const isTrans =
          item.formatLabel === 'Transition' ||
          t.hookStyle.toLowerCase().includes('transition') ||
          t.hookStyle.toLowerCase().includes('reveal') ||
          t.hookStyle.toLowerCase().includes('snap');
        if (!isTrans) return false;
      } else if (categoryFilter !== 'All' && t.category !== categoryFilter) {
        return false;
      }

      if (q) {
        const haystack = [
          t.title,
          t.audioTrack,
          t.artist,
          t.popularFace,
          t.language,
          t.category,
          item.title,
          item.caption,
          ...t.hashtags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [feedItems, searchQuery, focusedOnlyByTrend, selectedTrendId, eraFilter, categoryFilter]);

  const rediscoverSuggestions = useMemo(
    () =>
      getRediscoverSuggestions(
        allTrends,
        persisted.favoriteTrendIds,
        persisted.visitedTrendIds,
        suggestionSeed,
        4
      ),
    [allTrends, persisted.favoriteTrendIds, persisted.visitedTrendIds, suggestionSeed]
  );

  const lightboxRelated = useMemo(
    () => (lightboxTrend ? getRelatedSuggestions(lightboxTrend, allTrends, 4) : []),
    [lightboxTrend, allTrends]
  );

  const handleNavigateLightbox = useCallback(
    (dir: 'prev' | 'next') => {
      if (!lightboxTrend) return;
      const idx = allTrends.findIndex((t) => t.id === lightboxTrend.id);
      if (idx === -1) return;
      const nextIdx =
        dir === 'next'
          ? (idx + 1) % allTrends.length
          : (idx - 1 + allTrends.length) % allTrends.length;
      handleSelectTrend(allTrends[nextIdx], { openLightbox: true });
    },
    [allTrends, handleSelectTrend, lightboxTrend]
  );

  const handleResetFilters = () => {
    setEraFilter('all');
    setCategoryFilter('All');
    setSearchQuery('');
    setFocusedOnlyByTrend(false);
  };

  const openAddTrend = (presetUpcoming = false, initialQuery = '') => {
    setAddModalUpcomingDefault(presetUpcoming);
    setAddModalInitialQuery(initialQuery);
    setAddModalOpen(true);
  };

  const peakCount = allTrends.filter((t) => t.tier === 'peak').length;
  const globalCount = allTrends.filter((t) => t.origin === 'english-adapted').length;

  return (
    <div className="min-h-screen neon-backdrop text-[#F5F5F7] flex flex-col">
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenAddTrend={openAddTrend}
        savedCount={persisted.favoriteTrendIds.length}
      />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-10">
        {activeView === 'home' && (
          <>
            {/* Atmospheric Hero Intro */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="max-w-2xl">
                <h1 className="font-display text-[32px] sm:text-[42px] font-bold tracking-[-0.035em] leading-[1.06] text-white">
                  Peak Indian Reels
                </h1>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[#A1A1B5]">
                  Relive late-night viral dance peaks, glam transitions, smaller regional waves, and English crossovers adapted in India — including <span className="text-[#00E5FF]">Nicole Kidman</span>, <span className="text-[#FF2E7E]">Gulabi Sadi</span>, and <span className="text-[#F5F5F7]">Kacha Badam</span>.
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                <span className="text-[#FF2E7E]">{peakCount} peak</span>
                <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                <span className="text-[#A855F7]">{allTrends.length - peakCount} smaller</span>
                <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                <span className="text-[#00E5FF]">{globalCount} global</span>
              </div>
            </div>

            {/* Glowing Dark RGB Timeline */}
            <TimelineGraph
              trends={allTrends}
              selectedTrendId={selectedTrend.id}
              eraFilter={eraFilter}
              onSelectTrend={(trend) => handleSelectTrend(trend)}
              onSelectEra={(era) => {
                setEraFilter(era);
                setFocusedOnlyByTrend(false);
              }}
              onOpenAddUpcoming={() => openAddTrend(true)}
            />

            {/* Photo-first Peak Dance, Glam & Transitions Gallery */}
            <DanceFeed
              items={filteredFeedItems}
              categoryFilter={categoryFilter}
              searchQuery={searchQuery}
              selectedTrendId={selectedTrend.id}
              focusedOnlyByTrend={focusedOnlyByTrend}
              favoriteIds={favoriteSet}
              savedListTrendCounts={savedListTrendCounts}
              onCategoryChange={setCategoryFilter}
              onSearchChange={setSearchQuery}
              onClearTrendFocus={() => setFocusedOnlyByTrend(false)}
              onResetAllFilters={handleResetFilters}
              onOpenLightbox={(trend) => handleSelectTrend(trend, { openLightbox: true })}
              onToggleFavorite={handleToggleFavorite}
              onOpenSaveList={setSaveListTarget}
              onFetchAndAdd={(q) => openAddTrend(false, q)}
            />

            {/* Synchronized RGB Spotlight */}
            <TrendSpotlight
              trend={selectedTrend}
              isFavorite={favoriteSet.has(selectedTrend.id)}
              isPlayingBeat={playingBeatId === selectedTrend.id}
              listCountForTrend={savedListTrendCounts.get(selectedTrend.id) ?? 0}
              onToggleFavorite={handleToggleFavorite}
              onOpenSaveList={setSaveListTarget}
              onToggleBeat={handleToggleBeat}
              onCopyText={handleCopyText}
              onDeleteUserTrend={handleDeleteUserTrend}
              onOpenLightbox={(t) => handleSelectTrend(t, { openLightbox: true })}
            />

            {/* Compact Full Wave Index (Smaller Waves, Transitions & English → India) */}
            <MoreWavesIndex
              trends={allTrends}
              tierFilter={tierFilter}
              favoriteIds={favoriteSet}
              savedListTrendCounts={savedListTrendCounts}
              onTierFilterChange={setTierFilter}
              onSelectTrend={(trend) => handleSelectTrend(trend, { openLightbox: true })}
              onToggleFavorite={handleToggleFavorite}
              onOpenSaveList={setSaveListTarget}
            />

            {/* Smart Suggestions Rail */}
            <SuggestionsRail
              title="Suggested to Revisit"
              subtitle="Fresh peaks, transitions, and crossovers aligned with your vibe."
              suggestions={rediscoverSuggestions}
              onSelectTrend={(trend) => handleSelectTrend(trend, { openLightbox: true })}
              onRefresh={() => setSuggestionSeed((s) => s + 1)}
            />
          </>
        )}

        {activeView === 'feed' && (
          <div className="space-y-10">
            <DanceFeed
              items={filteredFeedItems}
              heading="Peak Dance, Glam & Transitions"
              subheading="Female-led viral moments — tap any frame for the real face lookup, Instagram hashtag, and beat preview."
              categoryFilter={categoryFilter}
              searchQuery={searchQuery}
              selectedTrendId={selectedTrend.id}
              focusedOnlyByTrend={focusedOnlyByTrend}
              favoriteIds={favoriteSet}
              savedListTrendCounts={savedListTrendCounts}
              onCategoryChange={setCategoryFilter}
              onSearchChange={setSearchQuery}
              onClearTrendFocus={() => setFocusedOnlyByTrend(false)}
              onResetAllFilters={handleResetFilters}
              onOpenLightbox={(trend) => handleSelectTrend(trend, { openLightbox: true })}
              onToggleFavorite={handleToggleFavorite}
              onOpenSaveList={setSaveListTarget}
              onFetchAndAdd={(q) => openAddTrend(false, q)}
            />

            <MoreWavesIndex
              trends={allTrends}
              tierFilter={tierFilter}
              favoriteIds={favoriteSet}
              savedListTrendCounts={savedListTrendCounts}
              onTierFilterChange={setTierFilter}
              onSelectTrend={(trend) => handleSelectTrend(trend, { openLightbox: true })}
              onToggleFavorite={handleToggleFavorite}
              onOpenSaveList={setSaveListTarget}
            />
          </div>
        )}

        {activeView === 'analytics' && (
          <AnalyticsView
            trends={allTrends}
            onSelectTrend={(trend) => {
              handleSelectTrend(trend);
              setActiveView('home');
            }}
            onFilterFeedByHashtag={(tag) => {
              setSearchQuery(tag);
              setCategoryFilter('All');
              setEraFilter('all');
              setFocusedOnlyByTrend(false);
              setActiveView('feed');
            }}
          />
        )}

        {activeView === 'saved' && (
          <SavedListsView
            trends={allTrends}
            favoriteIds={persisted.favoriteTrendIds}
            lists={persisted.savedLists}
            suggestionsFromSaves={rediscoverSuggestions}
            onToggleFavorite={handleToggleFavorite}
            onSelectTrend={(trend) => handleSelectTrend(trend, { openLightbox: true })}
            onCreateList={(name, desc) => handleCreateList(name, desc)}
            onRenameList={handleRenameList}
            onDeleteList={handleDeleteList}
            onRemoveTrendFromList={handleToggleTrendInList}
            onRefreshSuggestions={() => setSuggestionSeed((s) => s + 1)}
          />
        )}
      </main>

      <footer className="border-t border-[#242434] bg-[#09090D] mt-12">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#7C7C96]">
          <span>Reels Vault India · Peak icons, smaller waves, transitions &amp; global crossovers</span>
          <span>Favorites, lists &amp; custom entries are saved locally in your browser.</span>
        </div>
      </footer>

      <ReelLightbox
        trend={lightboxTrend}
        relatedSuggestions={lightboxRelated}
        isFavorite={lightboxTrend ? favoriteSet.has(lightboxTrend.id) : false}
        isPlayingBeat={lightboxTrend ? playingBeatId === lightboxTrend.id : false}
        listCountForTrend={lightboxTrend ? savedListTrendCounts.get(lightboxTrend.id) ?? 0 : 0}
        onClose={() => setLightboxTrendId(null)}
        onNavigate={handleNavigateLightbox}
        onSelectTrend={(t) => handleSelectTrend(t, { openLightbox: true })}
        onToggleFavorite={handleToggleFavorite}
        onOpenSaveList={setSaveListTarget}
        onToggleBeat={handleToggleBeat}
        onCopyText={handleCopyText}
      />

      <AddTrendModal
        isOpen={addModalOpen}
        defaultStatus={addModalUpcomingDefault ? 'upcoming' : 'archived'}
        initialQuery={addModalInitialQuery}
        onClose={() => {
          setAddModalOpen(false);
          setAddModalInitialQuery('');
        }}
        onAddTrend={handleAddTrend}
      />

      <SaveToListModal
        trend={saveListTarget}
        lists={persisted.savedLists}
        onClose={() => setSaveListTarget(null)}
        onToggleTrendInList={handleToggleTrendInList}
        onCreateListAndAdd={handleCreateList}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#171722] border border-[#00E5FF]/50 text-[#F5F5F7] text-xs font-medium shadow-[0_0_20px_-4px_rgba(0,229,255,0.5)]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

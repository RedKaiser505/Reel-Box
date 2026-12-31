import { useState } from 'react';
import {
  Check,
  ExternalLink,
  Heart,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { SavedList, SuggestionMatch, TrendEntry } from '../types/trends';
import {
  buildGoogleImagesUrl,
  buildInstagramHashtagUrl,
  formatPeakDate,
} from '../utils/revisitAndSuggestions';
import { SuggestionsRail } from './SuggestionsRail';

interface SavedListsViewProps {
  trends: TrendEntry[];
  favoriteIds: string[];
  lists: SavedList[];
  suggestionsFromSaves: SuggestionMatch[];
  onToggleFavorite: (trendId: string) => void;
  onSelectTrend: (trend: TrendEntry) => void;
  onCreateList: (name: string, description: string) => void;
  onRenameList: (listId: string, name: string) => void;
  onDeleteList: (listId: string) => void;
  onRemoveTrendFromList: (listId: string, trendId: string) => void;
  onRefreshSuggestions: () => void;
}

export function SavedListsView({
  trends,
  favoriteIds,
  lists,
  suggestionsFromSaves,
  onToggleFavorite,
  onSelectTrend,
  onCreateList,
  onRenameList,
  onDeleteList,
  onRemoveTrendFromList,
  onRefreshSuggestions,
}: SavedListsViewProps) {
  const [activeTab, setActiveTab] = useState<'favorites' | string>('favorites');
  const [newListName, setNewListName] = useState('');
  const [newListDesc, setNewListDesc] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingListId, setEditingListId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const trendMap = new Map(trends.map((t) => [t.id, t]));
  const favoriteTrends = favoriteIds
    .map((id) => trendMap.get(id))
    .filter((t): t is TrendEntry => Boolean(t));

  const currentList = activeTab === 'favorites'
    ? null
    : lists.find((l) => l.id === activeTab) ?? null;

  const displayedTrends = activeTab === 'favorites'
    ? favoriteTrends
    : currentList
      ? currentList.trendIds
          .map((id) => trendMap.get(id))
          .filter((t): t is TrendEntry => Boolean(t))
      : favoriteTrends;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    onCreateList(trimmed, newListDesc.trim() || 'Saved collection stored in this browser.');
    setNewListName('');
    setNewListDesc('');
    setShowCreateForm(false);
  };

  const commitRename = (listId: string) => {
    const trimmed = editingName.trim();
    if (trimmed) onRenameList(listId, trimmed);
    setEditingListId(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-[#00E5FF] tabular-nums">
            Browser-Saved · {favoriteTrends.length} Favorites · {lists.length} Custom Lists
          </p>
          <h1 className="mt-1 font-display text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] text-[#F5F5F7]">
            Saved Lists &amp; Favorites
          </h1>
          <p className="mt-1.5 text-sm text-[#9A9AB2]">
            Peak throwbacks, transitions, and global crossovers saved locally in your browser.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] hover:brightness-110 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          New Custom List
        </button>
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleCreateSubmit}
          className="bg-[#111118] border border-[#242434] rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <label className="md:col-span-4 space-y-1">
            <span className="text-xs font-medium text-[#B2B2C6]">List Name *</span>
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="e.g., Late Night Transitions"
              className="w-full h-10 px-3 text-sm bg-[#09090D] border border-[#242434] rounded-lg text-[#F5F5F7] focus:outline-none focus:border-[#00E5FF]"
            />
          </label>
          <label className="md:col-span-6 space-y-1">
            <span className="text-xs font-medium text-[#B2B2C6]">Description (optional)</span>
            <input
              type="text"
              value={newListDesc}
              onChange={(e) => setNewListDesc(e.target.value)}
              placeholder="Short note about this collection…"
              className="w-full h-10 px-3 text-sm bg-[#09090D] border border-[#242434] rounded-lg text-[#F5F5F7] focus:outline-none focus:border-[#00E5FF]"
            />
          </label>
          <div className="md:col-span-2 flex gap-2">
            <button
              type="submit"
              disabled={!newListName.trim()}
              className="flex-1 h-10 px-3 text-xs font-semibold text-white bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] disabled:opacity-40 rounded-lg cursor-pointer"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              aria-label="Cancel creating list"
              className="h-10 px-2.5 text-[#9A9AB2] hover:text-white border border-[#242434] bg-[#09090D] rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="lg:col-span-4 space-y-2">
          <button
            type="button"
            onClick={() => setActiveTab('favorites')}
            className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer ${
              activeTab === 'favorites'
                ? 'bg-[#171722] border-[#FF2E7E]/60 text-[#F5F5F7] shadow-[0_0_16px_-6px_rgba(255,46,126,0.5)]'
                : 'bg-[#111118] border-[#242434] text-[#9A9AB2] hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Heart className="w-4 h-4 text-[#FF2E7E] fill-current" aria-hidden="true" />
              <span className="font-medium text-sm">Favorites</span>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#8E8EA8]">
              {favoriteTrends.length}
            </span>
          </button>

          {lists.map((list) => {
            const active = activeTab === list.id;
            return (
              <div
                key={list.id}
                className={`w-full px-4 py-3 rounded-xl border transition-colors ${
                  active
                    ? 'bg-[#171722] border-[#00E5FF]/50 shadow-[0_0_16px_-6px_rgba(0,229,255,0.4)]'
                    : 'bg-[#111118] border-[#242434] hover:border-[#36364D]'
                }`}
              >
                {editingListId === list.id ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(list.id);
                        if (e.key === 'Escape') setEditingListId(null);
                      }}
                      autoFocus
                      className="flex-1 h-8 px-2 text-xs bg-[#09090D] border border-[#242434] rounded text-[#F5F5F7] focus:outline-none focus:border-[#00E5FF]"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(list.id)}
                      aria-label="Save name"
                      className="p-1.5 text-[#00E5FF] rounded cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab(list.id)}
                    className="w-full flex items-start justify-between gap-2 text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className={`text-sm font-medium truncate ${active ? 'text-[#F5F5F7]' : 'text-[#C8C8DC]'}`}>
                        {list.name}
                      </p>
                      <p className="text-xs text-[#7C7C96] line-clamp-1 mt-0.5">{list.description}</p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[#8E8EA8] shrink-0">
                      {list.trendIds.length}
                    </span>
                  </button>
                )}

                {active && editingListId !== list.id && (
                  <div className="mt-2.5 pt-2 border-t border-[#242434] flex items-center gap-3 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingListId(list.id);
                        setEditingName(list.name);
                      }}
                      className="inline-flex items-center gap-1 text-[#9A9AB2] hover:text-white cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      Rename
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteList(list.id);
                        setActiveTab('favorites');
                      }}
                      className="inline-flex items-center gap-1 text-[#FF2E7E] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </aside>

        <section className="lg:col-span-8 bg-[#111118] border border-[#242434] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#242434]">
            <h2 className="font-display text-lg font-bold text-[#F5F5F7]">
              {activeTab === 'favorites' ? 'Favorites' : currentList?.name || 'Saved Items'}
            </h2>
            <p className="text-xs text-[#8E8EA8] mt-0.5">
              {activeTab === 'favorites'
                ? 'Trends you hearted across the timeline, gallery, and wave index.'
                : currentList?.description || ''}
            </p>
          </div>

          {displayedTrends.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="font-display text-base font-semibold text-[#F5F5F7]">Nothing saved here yet</p>
              <p className="mt-1 text-xs text-[#8E8EA8]">
                Tap the heart or bookmark icon on any trend to build this list.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#1D1D2B]">
              {displayedTrends.map((trend) => (
                <div
                  key={trend.id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#171722] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrend(trend)}
                    className="text-left min-w-0 cursor-pointer"
                  >
                    <p className="font-display text-[15px] font-semibold text-[#F5F5F7] hover:text-[#FF2E7E] transition-colors truncate">
                      {trend.title}
                    </p>
                    <p className="text-xs text-[#8E8EA8] mt-0.5 truncate">
                      {trend.popularFace} · {formatPeakDate(trend.peakDate)}
                    </p>
                  </button>

                  <div className="flex items-center gap-4 shrink-0 text-xs">
                    <a
                      href={buildInstagramHashtagUrl(trend.primaryHashtag)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-[#FF2E7E] hover:underline"
                    >
                      #{trend.primaryHashtag}
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    <a
                      href={buildGoogleImagesUrl(trend.faceSearchQuery)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#00E5FF] hover:underline"
                    >
                      Face
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeTab === 'favorites') {
                          onToggleFavorite(trend.id);
                        } else if (currentList) {
                          onRemoveTrendFromList(currentList.id, trend.id);
                        }
                      }}
                      className="text-[#8E8EA8] hover:text-[#FF2E7E] transition-colors cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <SuggestionsRail
        title="Suggested From Your Saves"
        subtitle="Peaks, transitions, and English crossovers matching what you love."
        suggestions={suggestionsFromSaves}
        onSelectTrend={onSelectTrend}
        onRefresh={onRefreshSuggestions}
      />
    </div>
  );
}

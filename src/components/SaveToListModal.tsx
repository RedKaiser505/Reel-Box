import { useEffect, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { SavedList, TrendEntry } from '../types/trends';

interface SaveToListModalProps {
  trend: TrendEntry | null;
  lists: SavedList[];
  onClose: () => void;
  onToggleTrendInList: (listId: string, trendId: string) => void;
  onCreateListAndAdd: (name: string, description: string, initialTrendId?: string) => void;
}

export function SaveToListModal({
  trend,
  lists,
  onClose,
  onToggleTrendInList,
  onCreateListAndAdd,
}: SaveToListModalProps) {
  const [newListName, setNewListName] = useState('');

  useEffect(() => {
    if (!trend) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [trend, onClose]);

  if (!trend) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    onCreateListAndAdd(trimmed, 'Custom browser-saved collection.', trend.id);
    setNewListName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save to list"
      onClick={onClose}
    >
      <div
        className="rgb-card-glow rounded-2xl w-full max-w-[420px] overflow-hidden bg-[#111118]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#242434] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[#F5F5F7]">Save to list</h3>
            <p className="text-xs text-[#9A9AB2] truncate">{trend.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-[#9A9AB2] hover:text-white hover:bg-[#1D1D2B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-2 max-h-[280px] overflow-y-auto">
          {lists.length === 0 ? (
            <p className="text-xs text-[#7C7C96] py-4 text-center">
              No custom lists yet. Create your first one below.
            </p>
          ) : (
            lists.map((list) => {
              const isInList = list.trendIds.includes(trend.id);
              return (
                <button
                  key={list.id}
                  type="button"
                  onClick={() => onToggleTrendInList(list.id, trend.id)}
                  className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    isInList
                      ? 'border-[#00E5FF]/50 bg-[#00E5FF]/10'
                      : 'border-[#242434] hover:bg-[#1A1A27]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F5F5F7] truncate">{list.name}</p>
                    <p className="font-mono text-[11px] tabular-nums text-[#7C7C96]">
                      {list.trendIds.length} {list.trendIds.length === 1 ? 'item' : 'items'}
                    </p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded flex items-center justify-center shrink-0 border ${
                      isInList
                        ? 'bg-[#00E5FF] border-[#00E5FF] text-[#09090D]'
                        : 'border-[#464662]'
                    }`}
                  >
                    {isInList && <Check className="w-3.5 h-3.5" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleCreate}
          className="px-4 py-3.5 border-t border-[#242434] bg-[#0D0D14] flex gap-2"
        >
          <input
            type="text"
            value={newListName}
            onChange={(e) => setNewListName(e.target.value)}
            placeholder="New list name…"
            className="flex-1 h-9 px-3 text-xs bg-[#09090D] border border-[#242434] rounded-lg text-[#F5F5F7] placeholder:text-[#6E6E88] focus:outline-none focus:border-[#00E5FF]"
          />
          <button
            type="submit"
            disabled={!newListName.trim()}
            className="inline-flex items-center gap-1 px-3 h-9 text-xs font-semibold text-white bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] disabled:opacity-40 rounded-lg cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create
          </button>
        </form>
      </div>
    </div>
  );
}

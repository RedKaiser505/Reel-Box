import { DEFAULT_SAVED_LISTS } from '../data/seedTrends';
import type { PersistedState } from '../types/trends';

const STORAGE_KEY = 'reels-vault-india-state-v3';

export const DEFAULT_PERSISTED_STATE: PersistedState = {
  version: 3,
  favoriteTrendIds: ['kacha-badam', 'gulabi-sadi', 'aaj-ki-raat', 'nicole-kidman-adela'],
  savedLists: DEFAULT_SAVED_LISTS,
  userTrends: [],
  visitedTrendIds: ['kacha-badam'],
};

export function loadPersistedState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_PERSISTED_STATE;

    return {
      version: 1,
      favoriteTrendIds: Array.isArray(parsed.favoriteTrendIds)
        ? parsed.favoriteTrendIds.filter((id): id is string => typeof id === 'string')
        : DEFAULT_PERSISTED_STATE.favoriteTrendIds,
      savedLists: Array.isArray(parsed.savedLists)
        ? parsed.savedLists
        : DEFAULT_PERSISTED_STATE.savedLists,
      userTrends: Array.isArray(parsed.userTrends)
        ? parsed.userTrends
        : [],
      visitedTrendIds: Array.isArray(parsed.visitedTrendIds)
        ? parsed.visitedTrendIds.filter((id): id is string => typeof id === 'string')
        : [],
    };
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

export function savePersistedState(state: PersistedState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully skip if storage is disabled or full
  }
}

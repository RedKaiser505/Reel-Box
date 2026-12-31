export type TrendCategory =
  | 'Dance'
  | 'Glam & Fashion'
  | 'Folk Fusion'
  | 'Meme & Dialogue'
  | 'Aesthetic';

export type TrendLanguage =
  | 'Hindi'
  | 'Punjabi'
  | 'Marathi'
  | 'Tamil'
  | 'Bengali'
  | 'Malayalam'
  | 'English'
  | 'English-India'
  | 'Urdu / Fusion';

export type TrendStatus = 'archived' | 'upcoming';

export type TrendTier = 'peak' | 'smaller';

export type TrendOrigin = 'india' | 'english-adapted';

export type ReelFormat =
  | 'Hook Step'
  | 'Transition'
  | 'Editorial Dance'
  | 'Throwback Edit'
  | 'Group Sync';

export type AppView = 'home' | 'feed' | 'analytics' | 'saved';

export type EraFilter =
  | 'all'
  | '2020-2021'
  | '2022'
  | '2023'
  | '2024'
  | '2025-2026'
  | 'upcoming';

export type TierFilter = 'all' | 'peak' | 'smaller' | 'english-adapted';

export interface PosterPalette {
  bg: string;
  accent: string;
  ink: string;
  label: string;
}

export interface TrendSource {
  title?: string;
  url: string;
}

export interface ViralClipSegment {
  label: string; // e.g. "Title Chorus", "Viral Chant", "Sped-Up Bridge"
  startTime: string; // MM:SS
  endTime: string; // MM:SS
  startPct: number; // 0-100 approximate start position on song timeline
  endPct: number; // 0-100 approximate end position on song timeline
  lyricOrCue: string; // Short hook/beat-drop cue describing the viral moment
}

export interface TrendEntry {
  id: string;
  title: string;
  audioTrack: string;
  artist: string;
  composerOrRemix?: string;
  popularFace: string; // Real face / actress / creator who popularized the trend
  imageAlt: string; // Descriptive alt text of the real iconic trend look/face
  tier: TrendTier; // 'peak' mega-wave vs 'smaller' mid/niche wave
  origin: TrendOrigin; // Indian native vs English/global trend adapted in India
  indiaAdaptationNote?: string; // How Indian creators localized English/global trends
  peakDate: string; // YYYY-MM
  year: number;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  eraLabel: string;
  status: TrendStatus;
  category: TrendCategory;
  language: TrendLanguage;
  relativeMomentum: number | null; // 0-100 wave height for curated past trends; null for unpredicted upcoming
  estimatedLifespanWeeks: number | null;
  bpm: number;
  hookStyle: string;
  viralClip?: ViralClipSegment; // Most-used clip/section of the song on Reels
  primaryHashtag: string; // without leading '#'
  hashtags: string[]; // without leading '#'
  revisitQuery: string;
  faceSearchQuery: string; // Clean query to view real viral face/frame externally
  nostalgiaStory: string;
  criteriaNotes: string[];
  isUserCreated?: boolean;
  imageUrl?: string;
  sources?: TrendSource[];
  posterPalette: PosterPalette;
}

export interface ReelShowcaseItem {
  id: string;
  trendId: string;
  creatorStyleLabel: string;
  format: ReelFormat;
  title: string;
  caption: string;
  aspectRatio: '3:4' | '4:3';
  imageUrl?: string;
  imageAlt: string;
  bpm: number;
  primaryHashtag: string;
  hashtags: string[];
  revisitQuery: string;
  posterPalette: PosterPalette;
}

export interface SavedList {
  id: string;
  name: string;
  description: string;
  trendIds: string[];
  createdAt: string;
}

export interface SuggestionMatch {
  trend: TrendEntry;
  reason: string;
  score: number;
}

export interface PersistedState {
  version: number;
  favoriteTrendIds: string[];
  savedLists: SavedList[];
  userTrends: TrendEntry[];
  visitedTrendIds: string[];
}

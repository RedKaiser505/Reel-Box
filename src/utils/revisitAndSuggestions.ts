import type {
  SuggestionMatch,
  TrendCategory,
  TrendEntry,
  TrendLanguage,
} from '../types/trends';

/**
 * Strips leading '#' and non-alphanumeric/underscore chars to match Instagram tag URL format.
 */
export function sanitizeHashtag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

export function buildInstagramHashtagUrl(tag: string): string {
  const clean = sanitizeHashtag(tag) || 'indianreels';
  return `https://www.instagram.com/explore/tags/${encodeURIComponent(clean)}/`;
}

export function buildYouTubeSearchUrl(query: string): string {
  const clean = query.trim() || 'viral indian reels dance trend';
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(clean)}`;
}

export function buildGoogleImagesUrl(query: string): string {
  const clean = query.trim() || 'viral indian reels trend';
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(clean)}`;
}

export function formatPeakDate(peakDate: string): string {
  const [y, m] = peakDate.split('-');
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const idx = Number(m) - 1;
  if (!y || Number.isNaN(idx) || idx < 0 || idx > 11) return peakDate;
  return `${months[idx]} ${y}`;
}

export function getSuggestedHashtagsForForm(
  category: TrendCategory,
  language: TrendLanguage,
  title: string
): string[] {
  const baseByCategory: Record<TrendCategory, string[]> = {
    Dance: ['dancechallenge', 'hookstep', 'indiandance', 'dancereels', 'trendingdance'],
    'Glam & Fashion': ['fitcheckindia', 'outfittransition', 'fashionreels', 'grwmindia', 'styleedit'],
    'Folk Fusion': ['folkfusion', 'regionalvibes', 'desigrooves', 'culturalreels', 'indianfolk'],
    'Meme & Dialogue': ['desimemes', 'relatablereels', 'indiancomedy', 'dialogueedit', 'viralmemez'],
    Aesthetic: ['aestheticreels', 'cinematicindia', 'goldenhour', 'minivlog', 'slowmoedit'],
  };

  const byLanguage: Record<TrendLanguage, string[]> = {
    Hindi: ['bollywoodreels', 'hindisongs'],
    Punjabi: ['punjabireels', 'punjabidance'],
    Marathi: ['marathireels', 'marathipop'],
    Tamil: ['tamilsongs', 'kollywoodreels'],
    Bengali: ['bengalireels', 'banglasong'],
    Malayalam: ['malayalamreels', 'mollywood'],
    English: ['globalreels', 'viraltrendindia'],
    'English-India': ['desihiphop', 'explorepageindia'],
    'Urdu / Fusion': ['cokestudio', 'indiepakistan'],
  };

  const titleSlug = sanitizeHashtag(title);
  const pool = [
    ...(titleSlug.length >= 3 && titleSlug.length <= 26 ? [titleSlug] : []),
    ...baseByCategory[category],
    ...byLanguage[language],
  ];

  return Array.from(new Set(pool)).slice(0, 8);
}

/**
 * Deterministic client-side suggestion engine.
 * Finds related trends based on category, language, overlapping hashtags, era proximity, and BPM.
 */
export function getRelatedSuggestions(
  anchor: TrendEntry,
  allTrends: TrendEntry[],
  limit = 4
): SuggestionMatch[] {
  const anchorTags = new Set(anchor.hashtags.map((t) => sanitizeHashtag(t)));

  return allTrends
    .filter((t) => t.id !== anchor.id)
    .map((candidate) => {
      let score = 0;
      const reasons: string[] = [];

      if (candidate.category === anchor.category) {
        score += 30;
        reasons.push(`Same ${candidate.category.toLowerCase()} vibe`);
      }
      if (candidate.language === anchor.language) {
        score += 22;
        reasons.push(`${candidate.language} audio`);
      }

      const sharedTags = candidate.hashtags.filter((tag) =>
        anchorTags.has(sanitizeHashtag(tag))
      );
      if (sharedTags.length > 0) {
        score += sharedTags.length * 14;
        reasons.push(`Shares #${sharedTags[0]}`);
      }

      const bpmDiff = Math.abs(candidate.bpm - anchor.bpm);
      if (bpmDiff <= 8) {
        score += 18;
        reasons.push(`Similar tempo (${candidate.bpm} BPM)`);
      } else if (bpmDiff <= 15) {
        score += 8;
      }

      const yearDiff = Math.abs(candidate.year - anchor.year);
      if (yearDiff === 0 && candidate.status === 'archived') {
        score += 15;
        reasons.push(`Same ${candidate.year} era`);
      } else if (yearDiff === 1 && candidate.status === 'archived') {
        score += 7;
      }

      return {
        trend: candidate,
        score,
        reason: reasons[0] || `${candidate.year} archive pick`,
      };
    })
    .sort((a, b) => b.score - a.score || (b.trend.relativeMomentum ?? 0) - (a.trend.relativeMomentum ?? 0))
    .slice(0, limit);
}

/**
 * Generates "Rediscover Next" suggestions blending favorite profile + unvisited icons.
 */
export function getRediscoverSuggestions(
  allTrends: TrendEntry[],
  favoriteIds: string[],
  visitedIds: string[],
  seedOffset = 0,
  limit = 4
): SuggestionMatch[] {
  const favSet = new Set(favoriteIds);
  const visitedSet = new Set(visitedIds);
  const favTrends = allTrends.filter((t) => favSet.has(t.id));

  // Preferred categories/languages from saved favorites
  const preferredCats = new Map<string, number>();
  const preferredLangs = new Map<string, number>();
  favTrends.forEach((t) => {
    preferredCats.set(t.category, (preferredCats.get(t.category) ?? 0) + 1);
    preferredLangs.set(t.language, (preferredLangs.get(t.language) ?? 0) + 1);
  });

  const pool = allTrends.filter((t) => !favSet.has(t.id) && t.status === 'archived');
  if (pool.length === 0) return [];

  const scored = pool.map((trend, idx) => {
    let score = (trend.relativeMomentum ?? 50) * 0.4;
    let reason = `${trend.year} nostalgia pick`;

    if (!visitedSet.has(trend.id)) {
      score += 24;
      reason = 'Not explored yet';
    }
    if ((preferredCats.get(trend.category) ?? 0) > 0) {
      score += 20;
      reason = `Matches your ${trend.category.toLowerCase()} saves`;
    }
    if ((preferredLangs.get(trend.language) ?? 0) > 0) {
      score += 14;
      reason = `Because you saved ${trend.language}`;
    }

    // Gentle rotation when user clicks "Refresh Picks"
    const rotateBias = ((idx + seedOffset * 3) % 5) * 4;
    return { trend, score: score + rotateBias, reason };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function getQuarterFromMonth(month: number): 'Q1' | 'Q2' | 'Q3' | 'Q4' {
  if (month <= 3) return 'Q1';
  if (month <= 6) return 'Q2';
  if (month <= 9) return 'Q3';
  return 'Q4';
}

export function sortTrendsChronologically(trends: TrendEntry[]): TrendEntry[] {
  return [...trends].sort((a, b) => a.peakDate.localeCompare(b.peakDate));
}

export function parseHashtagInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\s,]+/)
        .map(sanitizeHashtag)
        .filter((t) => t.length >= 2)
    )
  ).slice(0, 10);
}

import { useMemo, useState } from 'react';
import { ArrowUpDown, ExternalLink } from 'lucide-react';
import type { TrendEntry } from '../types/trends';
import {
  buildGoogleImagesUrl,
  buildInstagramHashtagUrl,
  buildYouTubeSearchUrl,
  formatPeakDate,
  sanitizeHashtag,
} from '../utils/revisitAndSuggestions';

interface AnalyticsViewProps {
  trends: TrendEntry[];
  onSelectTrend: (trend: TrendEntry) => void;
  onFilterFeedByHashtag: (tag: string) => void;
}

type SortKey = 'peakDate' | 'relativeMomentum' | 'estimatedLifespanWeeks' | 'bpm';

export function AnalyticsView({
  trends,
  onSelectTrend,
  onFilterFeedByHashtag,
}: AnalyticsViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('relativeMomentum');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const archived = useMemo(() => trends.filter((t) => t.status === 'archived'), [trends]);

  const sortedTracks = useMemo(() => {
    return [...archived].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'peakDate') {
        cmp = a.peakDate.localeCompare(b.peakDate);
      } else {
        cmp = (a[sortKey] ?? 0) - (b[sortKey] ?? 0);
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [archived, sortKey, sortDir]);

  const hashtagStats = useMemo(() => {
    const map = new Map<string, { tag: string; count: number; totalMomentum: number }>();
    archived.forEach((t) => {
      t.hashtags.forEach((raw) => {
        const tag = sanitizeHashtag(raw);
        if (!tag) return;
        const existing = map.get(tag) ?? { tag, count: 0, totalMomentum: 0 };
        existing.count += 1;
        existing.totalMomentum += t.relativeMomentum ?? 75;
        map.set(tag, existing);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count || b.totalMomentum - a.totalMomentum)
      .slice(0, 14);
  }, [archived]);

  const languageStats = useMemo(() => {
    const map = new Map<string, number>();
    archived.forEach((t) => {
      map.set(t.language, (map.get(t.language) ?? 0) + 1);
    });
    return Array.from(map.entries())
      .map(([language, count]) => ({
        language,
        count,
        pct: archived.length ? Math.round((count / archived.length) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [archived]);

  const originStats = useMemo(() => {
    const india = archived.filter((t) => t.origin === 'india').length;
    const globalAdapted = archived.filter((t) => t.origin === 'english-adapted').length;
    const peak = archived.filter((t) => t.tier === 'peak').length;
    const smaller = archived.filter((t) => t.tier === 'smaller').length;
    return { india, globalAdapted, peak, smaller };
  }, [archived]);

  const avgBpm = archived.length
    ? Math.round(archived.reduce((acc, t) => acc + t.bpm, 0) / archived.length)
    : 0;

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const maxTagMomentum = hashtagStats[0]?.totalMomentum || 1;
  const maxLangCount = languageStats[0]?.count || 1;

  return (
    <div className="space-y-8">
      <div>
        <p className="font-mono text-xs text-[#00E5FF] tabular-nums">
          Archive Analytics · {archived.length} Trends (2021–2026)
        </p>
        <h1 className="mt-1 font-display text-[28px] sm:text-[32px] font-bold tracking-[-0.03em] text-[#F5F5F7]">
          Audio &amp; Viral Hashtag Analytics
        </h1>
        <p className="mt-1.5 text-sm text-[#9A9AB2] max-w-[66ch]">
          Compare peak icons, smaller Indian waves, and English-adapted global crossovers—click any hashtag to filter the feed or open Instagram.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111118] border border-[#242434] rounded-xl p-5">
          <p className="text-xs text-[#7C7C96]">Peak Icons</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#FF2E7E]">
            {originStats.peak}
          </p>
        </div>
        <div className="bg-[#111118] border border-[#242434] rounded-xl p-5">
          <p className="text-xs text-[#7C7C96]">Smaller Waves</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#A855F7]">
            {originStats.smaller}
          </p>
        </div>
        <div className="bg-[#111118] border border-[#242434] rounded-xl p-5">
          <p className="text-xs text-[#7C7C96]">English → India</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#00E5FF]">
            {originStats.globalAdapted}
          </p>
        </div>
        <div className="bg-[#111118] border border-[#242434] rounded-xl p-5">
          <p className="text-xs text-[#7C7C96]">Average Tempo</p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F5F5F7]">
            {avgBpm} <span className="text-sm font-normal text-[#7C7C96]">BPM</span>
          </p>
        </div>
      </div>

      {/* Hashtags + Language Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 bg-[#111118] border border-[#242434] rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#F5F5F7]">Top Viral Hashtags</h2>
          <p className="text-xs text-[#8E8EA8] mt-0.5 mb-5">
            Click a tag to filter the archive, or launch directly on Instagram.
          </p>

          <div className="space-y-3">
            {hashtagStats.map((stat) => {
              const widthPct = Math.max(8, Math.round((stat.totalMomentum / maxTagMomentum) * 100));
              return (
                <div key={stat.tag} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => onFilterFeedByHashtag(stat.tag)}
                        className="font-mono font-medium text-[#F5F5F7] hover:text-[#FF2E7E] transition-colors truncate cursor-pointer"
                      >
                        #{stat.tag}
                      </button>
                      <a
                        href={buildInstagramHashtagUrl(stat.tag)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#7C7C96] hover:text-[#00E5FF] shrink-0"
                      >
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#8E8EA8] shrink-0">
                      {stat.count} {stat.count === 1 ? 'trend' : 'trends'}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-[#1D1D2B] rounded-full overflow-hidden">
                    <div
                      className="h-full rgb-hairline rounded-full"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 bg-[#111118] border border-[#242434] rounded-xl p-6">
          <h2 className="font-display text-lg font-bold text-[#F5F5F7] mb-1">Language Breakdown</h2>
          <p className="text-xs text-[#8E8EA8] mb-5">
            Native regional tracks and global English crossovers.
          </p>
          <div className="space-y-3.5">
            {languageStats.map((row) => (
              <div key={row.language} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#F5F5F7]">{row.language}</span>
                  <span className="font-mono tabular-nums text-[#8E8EA8]">
                    {row.count} · {row.pct}%
                  </span>
                </div>
                <div className="h-1.5 w-full bg-[#1D1D2B] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(6, (row.count / maxLangCount) * 100)}%`,
                      background:
                        row.language === 'English' ? '#00E5FF' : '#FF2E7E',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Sortable Audio Table */}
      <section className="bg-[#111118] border border-[#242434] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#242434]">
          <h2 className="font-display text-lg font-bold text-[#F5F5F7]">Popular Audio &amp; Crossover Index</h2>
          <p className="text-xs text-[#8E8EA8] mt-0.5">
            Click any row to open its full spotlight, or jump directly to IG, Real Face, or Shorts.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0D0D14] border-b border-[#242434] text-[11px] font-medium text-[#8E8EA8]">
                <th className="py-3 px-6">Trend / Face</th>
                <th className="py-3 px-4 whitespace-nowrap">Mark</th>
                <th className="py-3 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('peakDate')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                  >
                    Peak <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('relativeMomentum')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                  >
                    Wave <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('bpm')}
                    className="inline-flex items-center gap-1 hover:text-white cursor-pointer"
                  >
                    BPM <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-6 text-right whitespace-nowrap">Revisit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1D1D2B] text-sm">
              {sortedTracks.map((t) => {
                const isEnglish = t.origin === 'english-adapted';
                return (
                  <tr
                    key={t.id}
                    onClick={() => onSelectTrend(t)}
                    className="hover:bg-[#171722] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-6">
                      <p className="font-medium text-[#F5F5F7]">{t.title}</p>
                      <p className="text-xs text-[#8E8EA8]">{t.popularFace}</p>
                    </td>
                    <td className="py-3 px-4 text-[11px] font-mono whitespace-nowrap">
                      <span className={isEnglish ? 'text-[#00E5FF]' : t.tier === 'peak' ? 'text-[#FF2E7E]' : 'text-[#A855F7]'}>
                        {isEnglish ? 'English → IN' : t.tier === 'peak' ? 'Peak' : 'Smaller'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-[#B2B2C6] whitespace-nowrap">
                      {formatPeakDate(t.peakDate)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#F5F5F7] font-medium">
                      {t.relativeMomentum ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#9A9AB2]">
                      {t.bpm}
                    </td>
                    <td
                      className="py-3 px-6 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-3 text-xs">
                        <a
                          href={buildInstagramHashtagUrl(t.primaryHashtag)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono text-[#FF2E7E] hover:underline"
                        >
                          IG
                        </a>
                        <a
                          href={buildGoogleImagesUrl(t.faceSearchQuery)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#00E5FF] hover:underline"
                        >
                          Face
                        </a>
                        <a
                          href={buildYouTubeSearchUrl(t.revisitQuery)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#A1A1B5] hover:text-white hover:underline"
                        >
                          Shorts
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

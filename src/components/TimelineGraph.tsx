import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { EraFilter, TrendEntry } from '../types/trends';
import { formatPeakDate, sortTrendsChronologically } from '../utils/revisitAndSuggestions';

interface TimelineGraphProps {
  trends: TrendEntry[];
  selectedTrendId: string;
  eraFilter: EraFilter;
  onSelectTrend: (trend: TrendEntry) => void;
  onSelectEra: (era: EraFilter) => void;
  onOpenAddUpcoming: () => void;
}

const ARCHIVE_START = 2021.05;
const ARCHIVE_END = 2026.95;
const UPCOMING_END = 2028.35;

const SVG_WIDTH = 1120;
const SVG_HEIGHT = 286;
const PAD_LEFT = 46;
const PAD_RIGHT = 28;
const PAD_TOP = 32;
const PAD_BOTTOM = 44;
const PLOT_W = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_H = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;

function dateToDecimalYear(peakDate: string): number {
  const [yStr, mStr] = peakDate.split('-');
  const y = Number(yStr);
  const m = Number(mStr) || 6;
  if (Number.isNaN(y)) return 2024;
  return y + (m - 0.5) / 12;
}

function xForYear(decimalYear: number): number {
  const clamped = Math.max(ARCHIVE_START, Math.min(UPCOMING_END, decimalYear));
  return PAD_LEFT + ((clamped - ARCHIVE_START) / (UPCOMING_END - ARCHIVE_START)) * PLOT_W;
}

function yForMomentum(val: number): number {
  const norm = Math.max(68, Math.min(104, val));
  return PAD_TOP + PLOT_H - ((norm - 72) / (104 - 72)) * PLOT_H;
}

const ERA_BUTTONS: { id: EraFilter; label: string }[] = [
  { id: 'all', label: 'All Years' },
  { id: '2020-2021', label: '2021' },
  { id: '2022', label: '2022' },
  { id: '2023', label: '2023' },
  { id: '2024', label: '2024' },
  { id: '2025-2026', label: '2025–26' },
  { id: 'upcoming', label: 'Upcoming' },
];

export function TimelineGraph({
  trends,
  selectedTrendId,
  eraFilter,
  onSelectTrend,
  onSelectEra,
  onOpenAddUpcoming,
}: TimelineGraphProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const archived = useMemo(
    () => sortTrendsChronologically(trends.filter((t) => t.status === 'archived')),
    [trends]
  );

  const upcoming = useMemo(
    () => sortTrendsChronologically(trends.filter((t) => t.status === 'upcoming')),
    [trends]
  );

  const archivePoints = useMemo(
    () =>
      archived.map((t) => ({
        trend: t,
        x: xForYear(dateToDecimalYear(t.peakDate)),
        y: yForMomentum(t.relativeMomentum ?? 82),
      })),
    [archived]
  );

  const upcomingPoints = useMemo(
    () =>
      upcoming.map((t, index) => {
        const rawYear = dateToDecimalYear(t.peakDate);
        const clampedYear = rawYear >= 2027 ? Math.min(UPCOMING_END - 0.12, rawYear) : 2027.25 + (index % 4) * 0.25;
        return {
          trend: t,
          x: xForYear(clampedYear),
          y: PAD_TOP + PLOT_H * 0.56 - (index % 3) * 26,
        };
      }),
    [upcoming]
  );

  const { linePath, areaPath } = useMemo(() => {
    if (archivePoints.length === 0) return { linePath: '', areaPath: '' };
    if (archivePoints.length === 1) {
      const p = archivePoints[0];
      return { linePath: `M ${p.x} ${p.y}`, areaPath: '' };
    }
    let d = `M ${archivePoints[0].x.toFixed(1)} ${archivePoints[0].y.toFixed(1)}`;
    for (let i = 0; i < archivePoints.length - 1; i++) {
      const p0 = archivePoints[i];
      const p1 = archivePoints[i + 1];
      const midX = (p0.x + p1.x) / 2;
      d += ` C ${midX.toFixed(1)} ${p0.y.toFixed(1)}, ${midX.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    const baseLineY = PAD_TOP + PLOT_H;
    const first = archivePoints[0];
    const last = archivePoints[archivePoints.length - 1];
    const area = `${d} L ${last.x.toFixed(1)} ${baseLineY} L ${first.x.toFixed(1)} ${baseLineY} Z`;
    return { linePath: d, areaPath: area };
  }, [archivePoints]);

  const dividerX = xForYear(ARCHIVE_END + 0.05);
  const yearTicks = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028];
  const activePoint =
    [...archivePoints, ...upcomingPoints].find((p) => p.trend.id === hoveredId) ??
    [...archivePoints, ...upcomingPoints].find((p) => p.trend.id === selectedTrendId) ??
    null;

  return (
    <section
      aria-label="Indian Reels trend timeline"
      className="bg-[#111118]/90 border border-[#242434] rounded-xl p-5 sm:p-6 shadow-[0_0_40px_-20px_rgba(168,85,247,0.35)]"
    >
      {/* Header + Era Filter */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-4">
        <div>
          <p className="font-mono text-[11px] text-[#8E8EA8] tabular-nums">
            India &amp; Global Crossovers · 2021 — Sep 2026 · Open Horizon 2027+
          </p>
          <h2 className="mt-1 font-display text-[22px] sm:text-[26px] font-bold tracking-[-0.025em] text-[#F5F5F7]">
            Trend Wave Timeline
          </h2>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar bg-[#09090D] p-1 rounded-lg border border-[#242434]">
          {ERA_BUTTONS.map((btn) => {
            const active = eraFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => onSelectEra(btn.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1D1D2B] text-[#F5F5F7] border border-[#FF2E7E]/50 shadow-[0_0_12px_-4px_rgba(255,46,126,0.7)]'
                    : 'text-[#8E8EA8] hover:text-[#F5F5F7] border border-transparent'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact inline legend distinguishing tiers & origin */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#9A9AB2] mb-3">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF2E7E] shadow-[0_0_8px_#FF2E7E]" aria-hidden="true" />
          Peak Icon
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border-[1.75px] border-[#A855F7] bg-[#111118]" aria-hidden="true" />
          Smaller Wave
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#00E5FF] shadow-[0_0_8px_#00E5FF]" aria-hidden="true" />
          English → India
        </span>
      </div>

      {/* SVG Graph */}
      <div className="relative overflow-x-auto no-scrollbar -mx-2 px-2">
        <div className="min-w-[800px] relative">
          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label="Interactive dark neon timeline graph plotting viral Indian Instagram Reels trends and adapted global English trends from 2021 to 2026"
          >
            <defs>
              <linearGradient id="rgbWaveStroke" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#FF2E7E" />
                <stop offset="52%" stopColor="#A855F7" />
                <stop offset="100%" stopColor="#00E5FF" />
              </linearGradient>
              <linearGradient id="rgbWaveFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF2E7E" stopOpacity="0.22" />
                <stop offset="55%" stopColor="#A855F7" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#09090D" stopOpacity="0" />
              </linearGradient>
              <pattern
                id="darkUpcomingHatch"
                width="10"
                height="10"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="10" stroke="#1E1E2C" strokeWidth="1.5" />
              </pattern>
              <filter id="neonGlow" x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="2.6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Future horizon zone */}
            <rect
              x={dividerX}
              y={PAD_TOP}
              width={SVG_WIDTH - PAD_RIGHT - dividerX}
              height={PLOT_H}
              fill="url(#darkUpcomingHatch)"
              opacity="0.9"
            />

            {/* Horizontal grid lines */}
            {[80, 90, 100].map((val) => {
              const y = yForMomentum(val);
              return (
                <g key={val}>
                  <line
                    x1={PAD_LEFT}
                    y1={y}
                    x2={SVG_WIDTH - PAD_RIGHT}
                    y2={y}
                    stroke="#1C1C28"
                    strokeWidth="1"
                  />
                  <text
                    x={PAD_LEFT - 10}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-[#6E6E88] font-mono text-[10px]"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Year ticks */}
            {yearTicks.map((year) => {
              const x = xForYear(year);
              const isFuture = year >= 2027;
              return (
                <g key={year}>
                  <line
                    x1={x}
                    y1={PAD_TOP}
                    x2={x}
                    y2={PAD_TOP + PLOT_H}
                    stroke={isFuture ? '#262638' : '#181824'}
                    strokeDasharray={isFuture ? '3 4' : undefined}
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={SVG_HEIGHT - 14}
                    textAnchor="middle"
                    className={`font-mono text-[11px] ${isFuture ? 'fill-[#6E6E88]' : 'fill-[#9A9AB2]'}`}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {year}
                  </text>
                </g>
              );
            })}

            {/* Boundary divider */}
            <line
              x1={dividerX}
              y1={PAD_TOP - 8}
              x2={dividerX}
              y2={PAD_TOP + PLOT_H}
              stroke="#464662"
              strokeDasharray="4 4"
              strokeWidth="1.2"
            />
            <text
              x={dividerX + 10}
              y={PAD_TOP + 15}
              className="fill-[#7C7C96] font-mono text-[10.5px]"
            >
              Open Upcoming Horizon · No Predictions
            </text>

            {/* Baseline */}
            <line
              x1={PAD_LEFT}
              y1={PAD_TOP + PLOT_H}
              x2={SVG_WIDTH - PAD_RIGHT}
              y2={PAD_TOP + PLOT_H}
              stroke="#2C2C40"
              strokeWidth="1"
            />

            {/* Future track */}
            <line
              x1={dividerX}
              y1={PAD_TOP + PLOT_H * 0.56}
              x2={SVG_WIDTH - PAD_RIGHT}
              y2={PAD_TOP + PLOT_H * 0.56}
              stroke="#34344A"
              strokeDasharray="5 5"
              strokeWidth="1.2"
            />

            {/* Glowing wave */}
            {areaPath && <path d={areaPath} fill="url(#rgbWaveFill)" />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="url(#rgbWaveStroke)"
                strokeWidth="2.1"
                strokeLinecap="round"
                filter="url(#neonGlow)"
              />
            )}

            {/* Active vertical guide */}
            {activePoint && (
              <line
                x1={activePoint.x}
                y1={PAD_TOP}
                x2={activePoint.x}
                y2={PAD_TOP + PLOT_H}
                stroke={activePoint.trend.origin === 'english-adapted' ? '#00E5FF' : '#FF2E7E'}
                strokeOpacity="0.35"
                strokeDasharray="2 3"
                strokeWidth="1"
              />
            )}

            {/* Archived nodes */}
            {archivePoints.map(({ trend, x, y }) => {
              const isSelected = trend.id === selectedTrendId;
              const isHovered = trend.id === hoveredId;
              const isEnglish = trend.origin === 'english-adapted';
              const isPeak = trend.tier === 'peak';
              const color = isEnglish ? '#00E5FF' : isPeak ? '#FF2E7E' : '#A855F7';

              const isDimmedByEra =
                eraFilter !== 'all' &&
                ((eraFilter === '2020-2021' && trend.year > 2021) ||
                  (eraFilter === '2022' && trend.year !== 2022) ||
                  (eraFilter === '2023' && trend.year !== 2023) ||
                  (eraFilter === '2024' && trend.year !== 2024) ||
                  (eraFilter === '2025-2026' && trend.year < 2025) ||
                  eraFilter === 'upcoming');

              const showLabel =
                isSelected ||
                isHovered ||
                trend.id === 'oo-antava' ||
                trend.id === 'kacha-badam' ||
                trend.id === 'kaavaalaa' ||
                trend.id === 'gulabi-sadi' ||
                trend.id === 'aaj-ki-raat' ||
                trend.id === 'nicole-kidman-adela';

              return (
                <g
                  key={trend.id}
                  onMouseEnter={() => setHoveredId(trend.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectTrend(trend)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  aria-label={`${trend.title}, ${trend.tier === 'peak' ? 'Peak icon' : 'Smaller wave'}, ${formatPeakDate(trend.peakDate)}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTrend(trend);
                    }
                  }}
                >
                  <circle cx={x} cy={y} r={13} fill="transparent" />
                  {(isSelected || isHovered) && (
                    <circle cx={x} cy={y} r={11} fill={color} fillOpacity="0.22" />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 6.2 : isHovered ? 5.8 : isPeak ? 4.8 : 3.6}
                    fill={isPeak || isEnglish || isSelected ? color : '#111118'}
                    stroke={color}
                    strokeWidth={isSelected ? 2 : 1.75}
                    opacity={isDimmedByEra && !isHovered && !isSelected ? 0.28 : 1}
                    filter={isSelected || isHovered ? 'url(#neonGlow)' : undefined}
                  />
                  {showLabel && (
                    <text
                      x={x}
                      y={Math.max(18, y - 13)}
                      textAnchor="middle"
                      className={`font-sans text-[11px] pointer-events-none ${
                        isSelected || isHovered
                          ? 'fill-[#F5F5F7] font-semibold'
                          : 'fill-[#B2B2C6] font-medium'
                      }`}
                    >
                      {trend.title.length > 16 ? `${trend.title.slice(0, 14)}…` : trend.title}
                    </text>
                  )}
                </g>
              );
            })}

            {/* User-added Upcoming nodes */}
            {upcomingPoints.map(({ trend, x, y }) => {
              const isSelected = trend.id === selectedTrendId;
              const isHovered = trend.id === hoveredId;
              return (
                <g
                  key={trend.id}
                  onMouseEnter={() => setHoveredId(trend.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectTrend(trend)}
                  className="cursor-pointer"
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTrend(trend);
                    }
                  }}
                >
                  <circle cx={x} cy={y} r={14} fill="transparent" />
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 6 : 4.8}
                    fill={isSelected ? '#00E5FF' : '#111118'}
                    stroke="#00E5FF"
                    strokeDasharray="2 1.5"
                    strokeWidth="1.75"
                  />
                  <text
                    x={x}
                    y={y - 12}
                    textAnchor="middle"
                    className={`font-sans text-[11px] pointer-events-none ${
                      isSelected || isHovered ? 'fill-[#F5F5F7] font-semibold' : 'fill-[#9A9AB2]'
                    }`}
                  >
                    {trend.title.length > 16 ? `${trend.title.slice(0, 14)}…` : trend.title}
                  </text>
                </g>
              );
            })}

            {upcomingPoints.length === 0 && (
              <text
                x={dividerX + (SVG_WIDTH - PAD_RIGHT - dividerX) / 2}
                y={PAD_TOP + PLOT_H * 0.56 + 24}
                textAnchor="middle"
                className="fill-[#7C7C96] font-sans text-[11px]"
              >
                Add future trends &amp; criteria as they drop
              </text>
            )}
          </svg>
        </div>
      </div>

      {/* Hover / Selected Readout */}
      <div className="mt-4 pt-3.5 border-t border-[#242434] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9A9AB2]">
          {activePoint ? (
            <>
              <span className="font-semibold text-[#F5F5F7]">{activePoint.trend.title}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#00E5FF]">
                {formatPeakDate(activePoint.trend.peakDate)}
              </span>
              <span aria-hidden="true">·</span>
              <span>Face: {activePoint.trend.popularFace}</span>
              <span aria-hidden="true">·</span>
              <span className={activePoint.trend.origin === 'english-adapted' ? 'text-[#00E5FF]' : activePoint.trend.tier === 'peak' ? 'text-[#FF2E7E]' : 'text-[#A855F7]'}>
                {activePoint.trend.origin === 'english-adapted'
                  ? 'English → India'
                  : activePoint.trend.tier === 'peak'
                    ? 'Peak Icon'
                    : 'Smaller Wave'}
              </span>
            </>
          ) : (
            <span>Click any node to jump straight to that wave’s look, hashtag, and face.</span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenAddUpcoming}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          Add Upcoming Trend
        </button>
      </div>
    </section>
  );
}

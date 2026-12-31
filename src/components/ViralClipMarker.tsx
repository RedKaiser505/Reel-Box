import { Music2 } from 'lucide-react';
import type { ViralClipSegment } from '../types/trends';

interface ViralClipMarkerProps {
  clip: ViralClipSegment;
  accent?: 'magenta' | 'cyan' | 'violet';
  compact?: boolean;
}

function clampPct(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

export function ViralClipMarker({
  clip,
  accent = 'magenta',
  compact = false,
}: ViralClipMarkerProps) {
  const start = clampPct(clip.startPct, 0, 92);
  const end = clampPct(clip.endPct, start + 6, 100);
  const width = Math.max(6, end - start);

  const barGradient =
    accent === 'cyan'
      ? 'linear-gradient(90deg, #00E5FF 0%, #A855F7 100%)'
      : accent === 'violet'
        ? 'linear-gradient(90deg, #A855F7 0%, #FF2E7E 100%)'
        : 'linear-gradient(90deg, #FF2E7E 0%, #00E5FF 100%)';

  const textColor =
    accent === 'cyan'
      ? 'text-[#00E5FF]'
      : accent === 'violet'
        ? 'text-[#C084FC]'
        : 'text-[#FF2E7E]';

  const glowShadow =
    accent === 'cyan'
      ? '0 0 12px rgba(0, 229, 255, 0.55)'
      : accent === 'violet'
        ? '0 0 12px rgba(168, 85, 247, 0.55)'
        : '0 0 12px rgba(255, 46, 126, 0.55)';

  // Deterministic pseudo-waveform ticks so the scrub track reads instantly as a song timeline
  const tickHeights = [30, 55, 42, 72, 48, 86, 62, 40, 78, 92, 65, 50, 84, 68, 44, 74, 58, 90, 52, 66, 46, 80, 60, 38, 70, 54, 42, 64, 48, 34];

  return (
    <div
      className={`rounded-lg border border-[#242434] bg-[#0B0B11] ${
        compact ? 'px-3 py-2.5' : 'px-3.5 py-3'
      } space-y-2`}
      aria-label={`Most-used song clip: ${clip.label} from ${clip.startTime} to ${clip.endTime}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Music2 className={`w-3.5 h-3.5 shrink-0 ${textColor}`} aria-hidden="true" />
          <span className="text-[11px] font-medium text-[#9A9AB2]">Most-used clip</span>
          <span className="text-[#4B4B64]" aria-hidden="true">·</span>
          <span className={`text-[11px] font-semibold truncate ${textColor}`}>
            {clip.label}
          </span>
        </div>

        <span className="font-mono text-[11px] font-medium tabular-nums text-[#F5F5F7] shrink-0">
          {clip.startTime} – {clip.endTime}
        </span>
      </div>

      {/* Mini song waveform scrub bar with glowing viral highlight */}
      <div className="relative h-5 flex items-center" role="presentation">
        <div className="absolute inset-0 flex items-center justify-between gap-[2px]">
          {tickHeights.map((h, i) => {
            const pct = (i / (tickHeights.length - 1)) * 100;
            const inClip = pct >= start && pct <= end;
            return (
              <span
                key={i}
                className="flex-1 rounded-full transition-colors"
                style={{
                  height: `${Math.round(h * 0.2)}px`,
                  background: inClip ? barGradient : '#252538',
                  opacity: inClip ? 1 : 0.65,
                }}
              />
            );
          })}
        </div>

        {/* Highlighted range bracket & start/end markers */}
        <div
          className="absolute top-0 bottom-0 rounded-sm pointer-events-none"
          style={{
            left: `${start}%`,
            width: `${width}%`,
            borderTop: `1px solid ${accent === 'cyan' ? '#00E5FF' : '#FF2E7E'}`,
            borderBottom: `1px solid ${accent === 'cyan' ? '#00E5FF' : '#FF2E7E'}`,
            boxShadow: glowShadow,
            background:
              accent === 'cyan'
                ? 'rgba(0, 229, 255, 0.08)'
                : 'rgba(255, 46, 126, 0.08)',
          }}
        >
          <span
            className="absolute -left-[2px] -top-[2px] w-[4px] h-[calc(100%+4px)] rounded-full"
            style={{ background: accent === 'cyan' ? '#00E5FF' : '#FF2E7E' }}
          />
          <span
            className="absolute -right-[2px] -top-[2px] w-[4px] h-[calc(100%+4px)] rounded-full"
            style={{ background: accent === 'cyan' ? '#A855F7' : '#00E5FF' }}
          />
        </div>
      </div>

      {clip.lyricOrCue && (
        <p className="text-[11px] leading-snug text-[#B2B2C6] truncate">
          {clip.lyricOrCue}
        </p>
      )}
    </div>
  );
}

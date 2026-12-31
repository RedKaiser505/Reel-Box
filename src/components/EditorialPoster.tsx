import { useState } from 'react';
import type { PosterPalette } from '../types/trends';

interface EditorialPosterProps {
  imageUrl?: string;
  imageAlt?: string;
  popularFace?: string;
  title: string;
  subtitle?: string;
  yearOrDate: string;
  bpm?: number;
  palette: PosterPalette;
  className?: string;
  aspectClass?: string;
  showCaptionOverlay?: boolean;
  isEnglishAdapted?: boolean;
}

export function EditorialPoster({
  imageUrl,
  imageAlt,
  popularFace,
  title,
  subtitle,
  yearOrDate,
  bpm,
  className = '',
  aspectClass = 'aspect-[3/4]',
  showCaptionOverlay = false,
  isEnglishAdapted = false,
}: EditorialPosterProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const hasValidImage = Boolean(imageUrl) && !imgFailed;
  const effectiveAlt = imageAlt || `${title} — popularized by ${popularFace || 'viral creators'}`;

  if (hasValidImage) {
    return (
      <div className={`relative overflow-hidden bg-[#171722] ${aspectClass} ${className}`}>
        <img
          src={imageUrl}
          alt={effectiveAlt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.04]"
        />
        {showCaptionOverlay && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#09090D]/95 via-[#09090D]/55 to-transparent flex flex-col justify-end p-4 text-white">
            <p className="font-mono text-[11px] tabular-nums tracking-tight text-[#E4E4EE]/90">
              Peak {yearOrDate}{bpm ? ` · ${bpm} BPM` : ''}
            </p>
            <p className="font-display text-[17px] font-bold leading-snug line-clamp-1 mt-0.5 text-white">
              {title}
            </p>
            {popularFace && (
              <p className="text-[11px] text-[#C8C8DC] line-clamp-1 mt-0.5">
                Face: {popularFace}
              </p>
            )}
          </div>
        )}
      </div>
    );
  }

  // Graceful descriptive dark neon fallback displaying the exact trend look alt text
  const accentHex = isEnglishAdapted ? '#00E5FF' : '#FF2E7E';
  const glowBg = isEnglishAdapted
    ? 'radial-gradient(circle at 80% 15%, rgba(0, 229, 255, 0.22), transparent 55%), radial-gradient(circle at 18% 88%, rgba(168, 85, 247, 0.18), transparent 60%), #111118'
    : 'radial-gradient(circle at 80% 15%, rgba(255, 46, 126, 0.22), transparent 55%), radial-gradient(circle at 18% 88%, rgba(168, 85, 247, 0.18), transparent 60%), #111118';

  return (
    <div
      className={`relative overflow-hidden flex flex-col justify-between p-5 border-b border-[#242434] ${aspectClass} ${className}`}
      style={{ background: glowBg }}
      role="img"
      aria-label={effectiveAlt}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[11px] tabular-nums text-[#B2B2C6] whitespace-nowrap">
          {yearOrDate}
        </span>
        <span
          className="font-mono text-[11px] font-medium whitespace-nowrap"
          style={{ color: accentHex }}
        >
          {isEnglishAdapted ? 'Global → India' : 'Wave Entry'}
        </span>
      </div>

      <div className="my-auto py-4 space-y-2">
        <p className="font-display text-[22px] sm:text-[24px] font-bold leading-[1.12] tracking-[-0.03em] text-[#F5F5F7]">
          {title}
        </p>
        {popularFace && (
          <p className="text-xs font-medium" style={{ color: accentHex }}>
            Face: {popularFace}
          </p>
        )}
        <p className="text-xs leading-relaxed text-[#B2B2C6] line-clamp-4">
          {effectiveAlt}
        </p>
        {subtitle && (
          <p className="text-[11px] text-[#7C7C96] line-clamp-1 pt-1">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between font-mono text-[11px] tabular-nums text-[#7C7C96]">
        <span>{bpm ? `${bpm} BPM` : 'Curated'}</span>
        <span>Open Real Look ↗</span>
      </div>
    </div>
  );
}

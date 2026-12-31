import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Play,
  Square,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type { TrendEntry } from '../types/trends';
import {
  buildGoogleImagesUrl,
  buildInstagramHashtagUrl,
  buildYouTubeSearchUrl,
  formatPeakDate,
} from '../utils/revisitAndSuggestions';
import { EditorialPoster } from './EditorialPoster';
import { ViralClipMarker } from './ViralClipMarker';

interface TrendSpotlightProps {
  trend: TrendEntry;
  isFavorite: boolean;
  isPlayingBeat: boolean;
  listCountForTrend: number;
  onToggleFavorite: (id: string) => void;
  onOpenSaveList: (trend: TrendEntry) => void;
  onToggleBeat: (trend: TrendEntry) => void;
  onCopyText: (text: string, label: string) => void;
  onDeleteUserTrend?: (id: string) => void;
  onOpenLightbox?: (trend: TrendEntry) => void;
  onFilterByTag?: (tag: string) => void;
}

export function TrendSpotlight({
  trend,
  isFavorite,
  isPlayingBeat,
  listCountForTrend,
  onToggleFavorite,
  onOpenSaveList,
  onToggleBeat,
  onCopyText,
  onDeleteUserTrend,
  onOpenLightbox,
}: TrendSpotlightProps) {
  const [copiedPack, setCopiedPack] = useState(false);

  const handleCopyAllTags = () => {
    const text = trend.hashtags.map((t) => `#${t}`).join(' ');
    onCopyText(text, 'Hashtag pack copied');
    setCopiedPack(true);
    window.setTimeout(() => setCopiedPack(false), 1800);
  };

  const isEnglish = trend.origin === 'english-adapted';

  return (
    <article className="rgb-card-glow rounded-xl overflow-hidden flex flex-col lg:grid lg:grid-cols-12 items-stretch">
      <div
        className="lg:col-span-5 group cursor-pointer"
        onClick={() => onOpenLightbox?.(trend)}
        role={onOpenLightbox ? 'button' : undefined}
        tabIndex={onOpenLightbox ? 0 : undefined}
        onKeyDown={(e) => {
          if (onOpenLightbox && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onOpenLightbox(trend);
          }
        }}
      >
        <EditorialPoster
          imageUrl={trend.imageUrl}
          imageAlt={trend.imageAlt}
          popularFace={trend.popularFace}
          title={trend.title}
          subtitle={trend.audioTrack}
          yearOrDate={formatPeakDate(trend.peakDate)}
          bpm={trend.bpm}
          palette={trend.posterPalette}
          aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[360px]"
          isEnglishAdapted={isEnglish}
        />
      </div>

      <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5 bg-[#111118]">
        <div>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-mono">
                <span className={isEnglish ? 'text-[#00E5FF]' : trend.tier === 'peak' ? 'text-[#FF2E7E]' : 'text-[#A855F7]'}>
                  {isEnglish ? 'English → India' : trend.tier === 'peak' ? 'Peak Icon' : 'Smaller Wave'}
                </span>
                <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                <span className="tabular-nums text-[#B2B2C6]">{formatPeakDate(trend.peakDate)}</span>
                <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                <span className="text-[#9A9AB2]">{trend.category}</span>
                <span className="text-[#4B4B64]" aria-hidden="true">·</span>
                <span className="text-[#9A9AB2]">{trend.language}</span>
              </div>

              <h3 className="mt-2 font-display text-[26px] sm:text-[32px] font-bold tracking-[-0.03em] leading-[1.1] text-[#F5F5F7]">
                {trend.title}
              </h3>

              <p className="mt-1.5 text-sm text-[#B2B2C6]">
                <span className="font-medium text-[#F5F5F7]">{trend.audioTrack}</span>
                <span aria-hidden="true" className="mx-1.5 text-[#52526B]">—</span>
                <span>{trend.artist}</span>
              </p>

              <p className="mt-2 text-xs text-[#9A9AB2]">
                Face of the trend:{' '}
                <span className="text-[#00E5FF] font-medium">{trend.popularFace}</span>
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onToggleFavorite(trend.id)}
                aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  isFavorite
                    ? 'border-[#FF2E7E]/50 bg-[#FF2E7E]/15 text-[#FF2E7E]'
                    : 'border-[#242434] text-[#9A9AB2] hover:text-white hover:bg-[#1A1A27]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => onOpenSaveList(trend)}
                aria-label="Save to custom list"
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  listCountForTrend > 0
                    ? 'border-[#00E5FF]/50 bg-[#00E5FF]/15 text-[#00E5FF]'
                    : 'border-[#242434] text-[#9A9AB2] hover:text-white hover:bg-[#1A1A27]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${listCountForTrend > 0 ? 'fill-current' : ''}`} />
              </button>
              {trend.isUserCreated && onDeleteUserTrend && (
                <button
                  type="button"
                  onClick={() => onDeleteUserTrend(trend.id)}
                  aria-label="Delete custom trend"
                  className="p-2 rounded-lg border border-[#242434] text-[#9A9AB2] hover:text-[#FF2E7E] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <p className="mt-4 text-[14.5px] leading-[1.65] text-[#C8C8DC] max-w-[68ch]">
            {trend.nostalgiaStory}
          </p>

          {trend.indiaAdaptationNote && (
            <p className="mt-3 text-xs leading-relaxed text-[#00E5FF]/90 bg-[#00E5FF]/8 border border-[#00E5FF]/25 rounded-lg px-3.5 py-2.5">
              How India adapted it: {trend.indiaAdaptationNote}
            </p>
          )}

          <div className="mt-5 pt-4 border-t border-[#242434] flex flex-wrap items-center gap-x-8 gap-y-3">
            <div>
              <p className="text-[11px] text-[#7C7C96]">Tempo</p>
              <p className="font-mono text-sm font-medium tabular-nums text-[#F5F5F7]">
                {trend.bpm} BPM
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#7C7C96]">Hook / Transition</p>
              <p className="text-sm font-medium text-[#F5F5F7]">{trend.hookStyle}</p>
            </div>
            {trend.status === 'archived' && trend.estimatedLifespanWeeks && (
              <div>
                <p className="text-[11px] text-[#7C7C96]">Peak Run</p>
                <p className="font-mono text-sm font-medium tabular-nums text-[#F5F5F7]">
                  {trend.estimatedLifespanWeeks} wks
                </p>
              </div>
            )}
          </div>

          {trend.viralClip && (
            <div className="mt-4">
              <ViralClipMarker
                clip={trend.viralClip}
                accent={isEnglish ? 'cyan' : trend.tier === 'peak' ? 'magenta' : 'violet'}
              />
            </div>
          )}

          {trend.criteriaNotes && trend.criteriaNotes.length > 0 && (
            <div className="mt-4 pt-3 border-t border-dashed border-[#34344A]">
              <p className="text-[11px] font-medium text-[#9A9AB2] mb-1.5">Tracking Criteria</p>
              <ul className="space-y-1 text-xs text-[#C8C8DC]">
                {trend.criteriaNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#00E5FF]">—</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Direct Revisit Bar */}
        <div className="pt-4 border-t border-[#242434] space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildInstagramHashtagUrl(trend.primaryHashtag)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] hover:brightness-110 transition-all shadow-[0_0_18px_-5px_rgba(255,46,126,0.75)] whitespace-nowrap"
            >
              Open #{trend.primaryHashtag} on IG
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>

            <a
              href={buildGoogleImagesUrl(trend.faceSearchQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#00E5FF] border border-[#00E5FF]/40 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 transition-colors whitespace-nowrap"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              View Real Face
            </a>

            <a
              href={buildYouTubeSearchUrl(trend.revisitQuery)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-[#E4E4EE] border border-[#242434] hover:bg-[#1A1A27] transition-colors whitespace-nowrap"
            >
              Shorts
              <ExternalLink className="w-3.5 h-3.5 text-[#7C7C96]" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => onToggleBeat(trend)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                isPlayingBeat
                  ? 'border-[#FF2E7E] bg-[#FF2E7E]/15 text-[#FF2E7E]'
                  : 'border-[#242434] text-[#E4E4EE] hover:bg-[#1A1A27]'
              }`}
            >
              {isPlayingBeat ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              {isPlayingBeat ? `Stop (${trend.bpm})` : `Beat (${trend.bpm})`}
            </button>

            <button
              type="button"
              onClick={handleCopyAllTags}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#9A9AB2] hover:text-white hover:bg-[#1A1A27] cursor-pointer whitespace-nowrap"
            >
              {copiedPack ? <Check className="w-3.5 h-3.5 text-[#00E5FF]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedPack ? 'Copied' : 'Copy Tags'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="text-[#7C7C96]">Tags:</span>
            {trend.hashtags.map((tag) => (
              <a
                key={tag}
                href={buildInstagramHashtagUrl(tag)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[#9A9AB2] hover:text-[#FF2E7E] hover:underline"
              >
                #{tag}
              </a>
            ))}
          </div>

          {trend.sources && trend.sources.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] pt-2 border-t border-[#1D1D2B]">
              <span className="text-[#7C7C96]">Sources:</span>
              {trend.sources.map((src) => {
                let host = src.url;
                try {
                  host = new URL(src.url).hostname.replace(/^www\./, '');
                } catch {
                  // Keep fallback label
                }
                return (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#00E5FF]/85 hover:text-[#00E5FF] hover:underline max-w-[220px] truncate"
                  >
                    <span className="truncate">{src.title || host}</span>
                    <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

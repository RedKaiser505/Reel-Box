import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Heart,
  Image as ImageIcon,
  Play,
  Square,
  X,
} from 'lucide-react';
import type { SuggestionMatch, TrendEntry } from '../types/trends';
import {
  buildGoogleImagesUrl,
  buildInstagramHashtagUrl,
  buildYouTubeSearchUrl,
  formatPeakDate,
} from '../utils/revisitAndSuggestions';
import { EditorialPoster } from './EditorialPoster';
import { ViralClipMarker } from './ViralClipMarker';

interface ReelLightboxProps {
  trend: TrendEntry | null;
  relatedSuggestions: SuggestionMatch[];
  isFavorite: boolean;
  isPlayingBeat: boolean;
  listCountForTrend: number;
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  onSelectTrend: (trend: TrendEntry) => void;
  onToggleFavorite: (trendId: string) => void;
  onOpenSaveList: (trend: TrendEntry) => void;
  onToggleBeat: (trend: TrendEntry) => void;
  onCopyText: (text: string, label: string) => void;
}

export function ReelLightbox({
  trend,
  relatedSuggestions,
  isFavorite,
  isPlayingBeat,
  listCountForTrend,
  onClose,
  onNavigate,
  onSelectTrend,
  onToggleFavorite,
  onOpenSaveList,
  onToggleBeat,
  onCopyText,
}: ReelLightboxProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!trend) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') onNavigate('prev');
      if (e.key === 'ArrowRight') onNavigate('next');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [trend, onClose, onNavigate]);

  if (!trend) return null;

  const isEnglish = trend.origin === 'english-adapted';

  const handleCopyPack = () => {
    onCopyText(trend.hashtags.map((t) => `#${t}`).join(' '), 'Hashtags copied');
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${trend.title} details`}
      onClick={onClose}
    >
      <div
        className="relative rgb-card-glow rounded-2xl w-full max-w-[980px] max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#0F0F16]/95 backdrop-blur-sm border-b border-[#242434] px-5 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums truncate">
            <span className={isEnglish ? 'text-[#00E5FF]' : trend.tier === 'peak' ? 'text-[#FF2E7E]' : 'text-[#A855F7]'}>
              {isEnglish ? 'English → India' : trend.tier === 'peak' ? 'Peak Icon' : 'Smaller Wave'}
            </span>
            <span className="text-[#4B4B64]" aria-hidden="true">·</span>
            <span className="text-[#B2B2C6]">{formatPeakDate(trend.peakDate)}</span>
            <span className="text-[#4B4B64]" aria-hidden="true">·</span>
            <span className="text-[#9A9AB2]">{trend.category}</span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('prev')}
              aria-label="Previous trend"
              className="p-2 rounded-lg text-[#9A9AB2] hover:text-white hover:bg-[#1D1D2B] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('next')}
              aria-label="Next trend"
              className="p-2 rounded-lg text-[#9A9AB2] hover:text-white hover:bg-[#1D1D2B] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="ml-1 p-2 rounded-lg text-[#9A9AB2] hover:text-white hover:bg-[#1D1D2B] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch bg-[#111118]">
          <div className="md:col-span-5 bg-[#0D0D14]">
            <EditorialPoster
              imageUrl={trend.imageUrl}
              imageAlt={trend.imageAlt}
              popularFace={trend.popularFace}
              title={trend.title}
              subtitle={trend.audioTrack}
              yearOrDate={formatPeakDate(trend.peakDate)}
              bpm={trend.bpm}
              palette={trend.posterPalette}
              aspectClass="aspect-[4/3] md:aspect-auto md:h-full md:min-h-[420px]"
              isEnglishAdapted={isEnglish}
            />
          </div>

          <div className="md:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.03em] text-[#F5F5F7]">
                    {trend.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#B2B2C6]">
                    <span className="font-medium text-white">{trend.audioTrack}</span> · {trend.artist}
                  </p>
                  <p className="mt-1.5 text-xs text-[#9A9AB2]">
                    Face of the trend: <span className="text-[#00E5FF] font-medium">{trend.popularFace}</span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(trend.id)}
                    aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                    className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                      isFavorite
                        ? 'border-[#FF2E7E]/50 bg-[#FF2E7E]/15 text-[#FF2E7E]'
                        : 'border-[#242434] text-[#9A9AB2] hover:text-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenSaveList(trend)}
                    aria-label="Save to list"
                    className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                      listCountForTrend > 0
                        ? 'border-[#00E5FF]/50 bg-[#00E5FF]/15 text-[#00E5FF]'
                        : 'border-[#242434] text-[#9A9AB2] hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${listCountForTrend > 0 ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              <p className="mt-4 text-sm leading-[1.65] text-[#C8C8DC]">{trend.nostalgiaStory}</p>

              {trend.indiaAdaptationNote && (
                <p className="mt-3 text-xs leading-relaxed text-[#00E5FF]/90 bg-[#00E5FF]/8 border border-[#00E5FF]/25 rounded-lg px-3.5 py-2.5">
                  How India adapted it: {trend.indiaAdaptationNote}
                </p>
              )}

              <div className="mt-5 grid grid-cols-3 gap-4 py-4 border-y border-[#242434]">
                <div>
                  <p className="text-[11px] text-[#7C7C96]">Era</p>
                  <p className="text-xs font-semibold text-[#F5F5F7] mt-0.5">{trend.eraLabel}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7C7C96]">Tempo</p>
                  <p className="font-mono text-xs font-semibold tabular-nums text-[#F5F5F7] mt-0.5">
                    {trend.bpm} BPM
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-[#7C7C96]">Peak Run</p>
                  <p className="font-mono text-xs font-semibold tabular-nums text-[#F5F5F7] mt-0.5">
                    {trend.estimatedLifespanWeeks ? `${trend.estimatedLifespanWeeks} wks` : 'Upcoming'}
                  </p>
                </div>
              </div>

              {trend.viralClip && (
                <div className="mt-4">
                  <ViralClipMarker
                    clip={trend.viralClip}
                    accent={isEnglish ? 'cyan' : trend.tier === 'peak' ? 'magenta' : 'violet'}
                    compact
                  />
                </div>
              )}

              <div className="mt-5 space-y-3">
                <p className="text-xs font-semibold text-[#F5F5F7]">Watch real clips &amp; face</p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={buildInstagramHashtagUrl(trend.primaryHashtag)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] hover:brightness-110 transition-all"
                  >
                    #{trend.primaryHashtag} on IG
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href={buildGoogleImagesUrl(trend.faceSearchQuery)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#00E5FF] border border-[#00E5FF]/40 bg-[#00E5FF]/10 hover:bg-[#00E5FF]/20 transition-colors"
                  >
                    <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    View Real Face
                  </a>
                  <a
                    href={buildYouTubeSearchUrl(trend.revisitQuery)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-[#E4E4EE] border border-[#242434] hover:bg-[#1A1A27] transition-colors"
                  >
                    Shorts
                    <ExternalLink className="w-3.5 h-3.5 text-[#7C7C96]" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onToggleBeat(trend)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      isPlayingBeat
                        ? 'border-[#FF2E7E] bg-[#FF2E7E]/15 text-[#FF2E7E]'
                        : 'border-[#242434] text-[#E4E4EE] hover:bg-[#1A1A27]'
                    }`}
                  >
                    {isPlayingBeat ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                    {isPlayingBeat ? 'Stop Beat' : 'Beat'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyPack}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-[#9A9AB2] hover:text-white hover:bg-[#1A1A27] cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-[#00E5FF]" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy Tags'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1.5 pt-1">
                  {trend.hashtags.map((tag) => (
                    <a
                      key={tag}
                      href={buildInstagramHashtagUrl(tag)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-[#9A9AB2] hover:text-[#FF2E7E] hover:underline"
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

            {relatedSuggestions.length > 0 && (
              <div className="pt-4 border-t border-[#242434]">
                <p className="text-xs font-semibold text-[#F5F5F7] mb-2.5">More like this</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {relatedSuggestions.slice(0, 4).map(({ trend: rel, reason }) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => onSelectTrend(rel)}
                      className="text-left p-2.5 rounded-lg border border-[#242434] hover:border-[#00E5FF]/60 bg-[#0D0D14] transition-colors cursor-pointer"
                    >
                      <p className="font-display text-xs font-semibold text-[#F5F5F7] line-clamp-1">
                        {rel.title}
                      </p>
                      <p className="text-[11px] text-[#8E8EA8] mt-0.5 line-clamp-1">
                        {formatPeakDate(rel.peakDate)} · {reason}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

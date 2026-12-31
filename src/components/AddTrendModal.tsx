import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ExternalLink, Loader2, Plus, Search, X } from 'lucide-react';
import { FUTURE_CRITERIA_SUGGESTIONS } from '../data/seedTrends';
import type {
  TrendCategory,
  TrendEntry,
  TrendLanguage,
  TrendOrigin,
  TrendSource,
  TrendStatus,
  TrendTier,
  ViralClipSegment,
} from '../types/trends';
import {
  getQuarterFromMonth,
  getSuggestedHashtagsForForm,
  parseHashtagInput,
  sanitizeHashtag,
} from '../utils/revisitAndSuggestions';
import { ViralClipMarker } from './ViralClipMarker';

interface AddTrendModalProps {
  isOpen: boolean;
  defaultStatus?: TrendStatus;
  initialQuery?: string;
  onClose: () => void;
  onAddTrend: (trend: TrendEntry) => void;
}

interface LookupPayload {
  title: string;
  audioTrack: string;
  artist: string;
  composerOrRemix?: string;
  popularFace: string;
  imageAlt: string;
  tier: TrendTier;
  origin: TrendOrigin;
  status: TrendStatus;
  indiaAdaptationNote?: string;
  peakDate: string;
  category: TrendCategory;
  language: TrendLanguage;
  bpm: number;
  hookStyle: string;
  viralClip?: ViralClipSegment;
  hashtags: string[];
  nostalgiaStory: string;
  revisitQuery: string;
  faceSearchQuery: string;
  sources: TrendSource[];
}

const CATEGORIES: TrendCategory[] = [
  'Dance',
  'Glam & Fashion',
  'Folk Fusion',
  'Meme & Dialogue',
  'Aesthetic',
];

const LANGUAGES: TrendLanguage[] = [
  'Hindi',
  'Punjabi',
  'Marathi',
  'Tamil',
  'Bengali',
  'Malayalam',
  'English',
  'English-India',
  'Urdu / Fusion',
];

export function AddTrendModal({
  isOpen,
  defaultStatus = 'upcoming',
  initialQuery = '',
  onClose,
  onAddTrend,
}: AddTrendModalProps) {
  const [lookupQuery, setLookupQuery] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [fetchedLabel, setFetchedLabel] = useState<string | null>(null);
  const [fetchedSources, setFetchedSources] = useState<TrendSource[]>([]);
  const [composerOrRemix, setComposerOrRemix] = useState<string | undefined>(undefined);
  const [fetchedImageAlt, setFetchedImageAlt] = useState('');
  const [indiaAdaptationNote, setIndiaAdaptationNote] = useState('');
  const [fetchedRevisitQuery, setFetchedRevisitQuery] = useState('');
  const [fetchedFaceSearchQuery, setFetchedFaceSearchQuery] = useState('');

  const [status, setStatus] = useState<TrendStatus>(defaultStatus);
  const [origin, setOrigin] = useState<TrendOrigin>('india');
  const [tier, setTier] = useState<TrendTier>('smaller');
  const [title, setTitle] = useState('');
  const [audioTrack, setAudioTrack] = useState('');
  const [artist, setArtist] = useState('');
  const [popularFace, setPopularFace] = useState('');
  const [peakDate, setPeakDate] = useState(defaultStatus === 'upcoming' ? '2027-02' : '2026-06');
  const [category, setCategory] = useState<TrendCategory>('Dance');
  const [language, setLanguage] = useState<TrendLanguage>('Hindi');
  const [bpm, setBpm] = useState(122);
  const [hookStyle, setHookStyle] = useState('');
  const [clipLabel, setClipLabel] = useState('');
  const [clipStartTime, setClipStartTime] = useState('');
  const [clipEndTime, setClipEndTime] = useState('');
  const [clipStartPct, setClipStartPct] = useState(24);
  const [clipEndPct, setClipEndPct] = useState(38);
  const [clipCue, setClipCue] = useState('');
  const [hashtagInput, setHashtagInput] = useState('');
  const [nostalgiaStory, setNostalgiaStory] = useState('');
  const [selectedCriteria, setSelectedCriteria] = useState<string[]>([]);
  const [customCriterion, setCustomCriterion] = useState('');
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const autoTriggeredForRef = useRef<string | null>(null);

  const runLookup = useCallback(async (rawInput: string) => {
    const query = rawInput.trim();
    if (query.length < 2) {
      setLookupError('Enter a trend title, song name, or keyword (at least 2 characters).');
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsFetching(true);
    setLookupError(null);
    setError(null);
    setFetchedLabel(null);

    try {
      const response = await fetch('/api/trends/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
        signal: controller.signal,
      });

      let data: Partial<LookupPayload> & { error?: string } = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        throw new Error(data.error || `Lookup failed (HTTP ${response.status}).`);
      }

      if (data.status) setStatus(data.status);
      if (data.origin) setOrigin(data.origin);
      if (data.tier) setTier(data.tier);
      if (data.title) setTitle(data.title);
      if (data.audioTrack) setAudioTrack(data.audioTrack);
      if (data.artist) setArtist(data.artist);
      setComposerOrRemix(data.composerOrRemix || undefined);
      if (data.popularFace) setPopularFace(data.popularFace);
      if (data.peakDate) setPeakDate(data.peakDate);
      if (data.category) setCategory(data.category);
      if (data.language) setLanguage(data.language);
      if (typeof data.bpm === 'number' && Number.isFinite(data.bpm)) setBpm(data.bpm);
      if (data.hookStyle) setHookStyle(data.hookStyle);
      if (data.viralClip) {
        setClipLabel(data.viralClip.label || '');
        setClipStartTime(data.viralClip.startTime || '');
        setClipEndTime(data.viralClip.endTime || '');
        setClipStartPct(
          typeof data.viralClip.startPct === 'number' ? data.viralClip.startPct : 24
        );
        setClipEndPct(
          typeof data.viralClip.endPct === 'number' ? data.viralClip.endPct : 38
        );
        setClipCue(data.viralClip.lyricOrCue || '');
      }
      if (Array.isArray(data.hashtags) && data.hashtags.length > 0) {
        setHashtagInput(data.hashtags.map((t) => `#${sanitizeHashtag(t)}`).join(' '));
      }
      if (data.nostalgiaStory) setNostalgiaStory(data.nostalgiaStory);
      setFetchedImageAlt(data.imageAlt || '');
      setIndiaAdaptationNote(data.indiaAdaptationNote || '');
      setFetchedRevisitQuery(data.revisitQuery || '');
      setFetchedFaceSearchQuery(data.faceSearchQuery || '');
      setFetchedSources(Array.isArray(data.sources) ? data.sources : []);
      setFetchedLabel(`Fetched details for “${data.title || query}” — review and save below.`);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setLookupError(
        err instanceof Error ? err.message : 'Unable to fetch trend details right now.'
      );
    } finally {
      if (abortRef.current === controller) {
        setIsFetching(false);
      }
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setStatus(defaultStatus);
      setPeakDate(defaultStatus === 'upcoming' ? '2027-02' : '2026-06');
      setError(null);
      setLookupError(null);

      const trimmedInit = initialQuery.trim();
      if (trimmedInit) {
        setLookupQuery(trimmedInit);
        if (autoTriggeredForRef.current !== trimmedInit) {
          autoTriggeredForRef.current = trimmedInit;
          void runLookup(trimmedInit);
        }
      }
    } else {
      abortRef.current?.abort();
      setIsFetching(false);
      autoTriggeredForRef.current = null;
    }
  }, [isOpen, defaultStatus, initialQuery, runLookup]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const suggestedTags = useMemo(
    () => getSuggestedHashtagsForForm(category, language, title),
    [category, language, title]
  );

  if (!isOpen) return null;

  const currentParsedTags = parseHashtagInput(hashtagInput);

  const appendSuggestedTag = (tag: string) => {
    const clean = sanitizeHashtag(tag);
    if (!clean || currentParsedTags.includes(clean)) return;
    setHashtagInput((prev) => (prev.trim() ? `${prev.trim()} #${clean}` : `#${clean}`));
  };

  const toggleCriterion = (item: string) => {
    setSelectedCriteria((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const addCustomCriterion = () => {
    const trimmed = customCriterion.trim();
    if (!trimmed) return;
    if (!selectedCriteria.includes(trimmed)) {
      setSelectedCriteria((prev) => [...prev, trimmed]);
    }
    setCustomCriterion('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a trend title (or use Fetch Details above).');
      return;
    }
    if (!audioTrack.trim()) {
      setError('Please enter the audio track or sound name.');
      return;
    }

    const [yearStr, monthStr] = peakDate.split('-');
    const year = Number(yearStr) || (status === 'upcoming' ? 2027 : 2026);
    const month = Number(monthStr) || 1;
    const parsedTags = parseHashtagInput(hashtagInput);
    const primary = parsedTags[0] || sanitizeHashtag(title) || 'indianreels';
    const finalTags = parsedTags.length > 0 ? parsedTags : [primary, 'indianreels'];
    const face = popularFace.trim() || artist.trim() || 'Community creators';

    const hasClip =
      Boolean(clipLabel.trim()) || (Boolean(clipStartTime.trim()) && Boolean(clipEndTime.trim()));
    const normalizedClip: ViralClipSegment | undefined = hasClip
      ? {
          label: clipLabel.trim() || 'Most-Used Clip',
          startTime: clipStartTime.trim() || '0:42',
          endTime: clipEndTime.trim() || '1:02',
          startPct: Math.max(0, Math.min(88, Number(clipStartPct) || 24)),
          endPct: Math.max(
            Math.max(0, Math.min(88, Number(clipStartPct) || 24)) + 8,
            Math.min(100, Number(clipEndPct) || 38)
          ),
          lyricOrCue: clipCue.trim() || hookStyle.trim() || 'Viral hook segment',
        }
      : undefined;

    const newTrend: TrendEntry = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: title.trim(),
      audioTrack: audioTrack.trim(),
      artist: artist.trim() || 'Independent / Viral Audio',
      composerOrRemix,
      popularFace: face,
      imageAlt:
        fetchedImageAlt.trim() ||
        `${face} performing the viral ${title.trim()} ${category.toLowerCase()} trend on Instagram Reels`,
      tier,
      origin,
      indiaAdaptationNote:
        origin === 'english-adapted'
          ? indiaAdaptationNote.trim() ||
            nostalgiaStory.trim() ||
            'Global sound localized by Indian dance & fashion creators.'
          : undefined,
      peakDate,
      year,
      quarter: getQuarterFromMonth(month),
      eraLabel: status === 'upcoming' ? 'User-Logged Upcoming' : `${year} Archive Entry`,
      status,
      category,
      language,
      relativeMomentum: status === 'upcoming' ? null : tier === 'peak' ? 94 : 83,
      estimatedLifespanWeeks: status === 'upcoming' ? null : 8,
      bpm: Math.max(70, Math.min(180, Number(bpm) || 120)),
      hookStyle:
        hookStyle.trim() ||
        (status === 'upcoming' ? 'Pending criteria' : 'Custom transition / dance'),
      viralClip: normalizedClip,
      primaryHashtag: primary,
      hashtags: finalTags,
      revisitQuery:
        fetchedRevisitQuery.trim() || `${title.trim()} ${audioTrack.trim()} instagram reels`,
      faceSearchQuery:
        fetchedFaceSearchQuery.trim() || `${face} ${title.trim()} viral reel look`,
      nostalgiaStory:
        nostalgiaStory.trim() ||
        (status === 'upcoming'
          ? 'Added to the open upcoming horizon to track as criteria emerge.'
          : 'Added to your personal dark-mode Reels archive.'),
      criteriaNotes: selectedCriteria,
      isUserCreated: true,
      sources: fetchedSources.length > 0 ? fetchedSources : undefined,
      posterPalette:
        origin === 'english-adapted'
          ? { bg: '#111118', accent: '#00E5FF', ink: '#F5F5F7', label: 'English Adapted' }
          : {
              bg: '#111118',
              accent: tier === 'peak' ? '#FF2E7E' : '#A855F7',
              ink: '#F5F5F7',
              label: tier === 'peak' ? 'Peak Icon' : 'Smaller Wave',
            },
    };

    onAddTrend(newTrend);

    setLookupQuery('');
    setLookupError(null);
    setFetchedLabel(null);
    setFetchedSources([]);
    setComposerOrRemix(undefined);
    setFetchedImageAlt('');
    setIndiaAdaptationNote('');
    setFetchedRevisitQuery('');
    setFetchedFaceSearchQuery('');
    setTitle('');
    setAudioTrack('');
    setArtist('');
    setPopularFace('');
    setHookStyle('');
    setClipLabel('');
    setClipStartTime('');
    setClipEndTime('');
    setClipStartPct(24);
    setClipEndPct(38);
    setClipCue('');
    setHashtagInput('');
    setNostalgiaStory('');
    setSelectedCriteria([]);
    setCustomCriterion('');
    setError(null);
    onClose();
  };

  const inputClass =
    'w-full h-10 px-3 text-sm bg-[#09090D] border border-[#242434] rounded-lg text-[#F5F5F7] placeholder:text-[#6E6E88] focus:outline-none focus:border-[#00E5FF]';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add trend"
      onClick={onClose}
    >
      <div
        className="rgb-card-glow rounded-2xl w-full max-w-[640px] max-h-[90vh] overflow-y-auto bg-[#111118]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-[#111118] border-b border-[#242434] px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F5F5F7]">Add Trend Entry</h2>
            <p className="text-xs text-[#9A9AB2] mt-0.5">
              Type a trend title or keyword to auto-fetch details from the web, or enter manually.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-[#9A9AB2] hover:text-white hover:bg-[#1D1D2B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Auto-Fetch Details Bar */}
          <div className="p-3.5 rounded-xl bg-[#0D0D14] border border-[#00E5FF]/30 space-y-2.5">
            <label className="block text-xs font-semibold text-[#00E5FF]">
              Auto-Fetch Trend Details
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#6E6E88] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void runLookup(lookupQuery || title);
                    }
                  }}
                  placeholder="e.g., Manike Mage Hithe, Biba, Jiggle Jiggle…"
                  aria-label="Trend title or keyword to auto-fetch"
                  className="w-full h-10 pl-9 pr-3 text-sm bg-[#09090D] border border-[#242434] rounded-lg text-[#F5F5F7] placeholder:text-[#6E6E88] focus:outline-none focus:border-[#00E5FF]"
                />
              </div>
              <button
                type="button"
                disabled={isFetching}
                onClick={() => void runLookup(lookupQuery || title)}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-semibold text-[#09090D] bg-[#00E5FF] hover:brightness-110 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg whitespace-nowrap cursor-pointer shrink-0 transition-all"
              >
                {isFetching ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    Researching…
                  </>
                ) : (
                  'Fetch Details'
                )}
              </button>
            </div>

            {lookupError && (
              <p className="text-xs text-[#FF2E7E] bg-[#FF2E7E]/10 border border-[#FF2E7E]/30 px-3 py-2 rounded-lg">
                {lookupError}
              </p>
            )}

            {fetchedLabel && (
              <div className="space-y-1.5 text-xs text-[#C8C8DC] bg-[#00E5FF]/8 border border-[#00E5FF]/25 px-3 py-2 rounded-lg">
                <p className="flex items-center gap-1.5 font-medium text-[#00E5FF]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{fetchedLabel}</span>
                </p>
                {fetchedSources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] pl-5">
                    <span className="text-[#8E8EA8]">Sources:</span>
                    {fetchedSources.map((src) => {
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
                          className="inline-flex items-center gap-1 text-[#B2B2C6] hover:text-[#00E5FF] hover:underline max-w-[200px] truncate"
                        >
                          <span className="truncate">{src.title || host}</span>
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Status Toggle */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#09090D] rounded-lg border border-[#242434]">
            <button
              type="button"
              onClick={() => {
                setStatus('upcoming');
                if (peakDate < '2027-01') setPeakDate('2027-02');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                status === 'upcoming'
                  ? 'bg-[#1D1D2B] text-[#00E5FF] border border-[#00E5FF]/40'
                  : 'text-[#8E8EA8] hover:text-white border border-transparent'
              }`}
            >
              Upcoming Horizon (2027+)
            </button>
            <button
              type="button"
              onClick={() => {
                setStatus('archived');
                if (peakDate >= '2027-01') setPeakDate('2026-06');
              }}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                status === 'archived'
                  ? 'bg-[#1D1D2B] text-[#FF2E7E] border border-[#FF2E7E]/40'
                  : 'text-[#8E8EA8] hover:text-white border border-transparent'
              }`}
            >
              Past Archive (2020–26)
            </button>
          </div>

          {error && (
            <p className="text-xs text-[#FF2E7E] bg-[#FF2E7E]/10 border border-[#FF2E7E]/30 px-3 py-2 rounded-lg">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Trend Title *</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Manike Mage Hithe"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Audio Track / Sound *</span>
              <input
                type="text"
                value={audioTrack}
                onChange={(e) => setAudioTrack(e.target.value)}
                placeholder="Track or remix name"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Artist / Creator</span>
              <input
                type="text"
                value={artist}
                onChange={(e) => setArtist(e.target.value)}
                placeholder="Artist name"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Face of the Trend</span>
              <input
                type="text"
                value={popularFace}
                onChange={(e) => setPopularFace(e.target.value)}
                placeholder="Actress or viral creator"
                className={inputClass}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Wave Tier</span>
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value as TrendTier)}
                className={inputClass}
              >
                <option value="peak">Peak Icon</option>
                <option value="smaller">Smaller Wave</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Origin</span>
              <select
                value={origin}
                onChange={(e) => setOrigin(e.target.value as TrendOrigin)}
                className={inputClass}
              >
                <option value="india">India Native</option>
                <option value="english-adapted">English → India Adapted</option>
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">
                {status === 'upcoming' ? 'Target Month' : 'Peak Month'}
              </span>
              <input
                type="month"
                value={peakDate}
                onChange={(e) => setPeakDate(e.target.value)}
                className={`${inputClass} font-mono`}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as TrendCategory)}
                className={inputClass}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Language</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as TrendLanguage)}
                className={inputClass}
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">Tempo (BPM)</span>
              <input
                type="number"
                min={70}
                max={180}
                value={bpm}
                onChange={(e) => setBpm(Number(e.target.value))}
                className={`${inputClass} font-mono tabular-nums`}
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#B2B2C6]">Hook / Transition Move</span>
            <input
              type="text"
              value={hookStyle}
              onChange={(e) => setHookStyle(e.target.value)}
              placeholder="e.g., Mirror snap into saree reveal on beat 4"
              className={inputClass}
            />
          </label>

          {/* Most-Used Song Clip Marker */}
          <div className="p-3.5 rounded-xl bg-[#0D0D14] border border-[#242434] space-y-3">
            <p className="text-xs font-semibold text-[#F5F5F7]">
              Most-Used Part of Song (Optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#9A9AB2]">Section Label</span>
                <input
                  type="text"
                  value={clipLabel}
                  onChange={(e) => setClipLabel(e.target.value)}
                  placeholder="e.g., Title Chorus"
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#9A9AB2]">Start Time</span>
                <input
                  type="text"
                  value={clipStartTime}
                  onChange={(e) => setClipStartTime(e.target.value)}
                  placeholder="0:44"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#9A9AB2]">End Time</span>
                <input
                  type="text"
                  value={clipEndTime}
                  onChange={(e) => setClipEndTime(e.target.value)}
                  placeholder="1:04"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-medium text-[#9A9AB2]">Beat / Hook Cue</span>
              <input
                type="text"
                value={clipCue}
                onChange={(e) => setClipCue(e.target.value)}
                placeholder="e.g., Bouncy drop right into the saree spin"
                className={inputClass}
              />
            </label>
            {(clipLabel.trim() || (clipStartTime.trim() && clipEndTime.trim())) && (
              <ViralClipMarker
                compact
                accent={origin === 'english-adapted' ? 'cyan' : tier === 'peak' ? 'magenta' : 'violet'}
                clip={{
                  label: clipLabel.trim() || 'Most-Used Clip',
                  startTime: clipStartTime.trim() || '0:42',
                  endTime: clipEndTime.trim() || '1:02',
                  startPct: clipStartPct,
                  endPct: clipEndPct,
                  lyricOrCue: clipCue.trim(),
                }}
              />
            )}
          </div>

          {origin === 'english-adapted' && (
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#00E5FF]">
                How India Adapted It
              </span>
              <input
                type="text"
                value={indiaAdaptationNote}
                onChange={(e) => setIndiaAdaptationNote(e.target.value)}
                placeholder="e.g., Turned into desi saree transition & late-night glam lipsync edits"
                className={inputClass}
              />
            </label>
          )}

          {/* Hashtags + live suggested chips */}
          <div className="space-y-2">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-[#B2B2C6]">
                Instagram Hashtags (space or comma separated)
              </span>
              <input
                type="text"
                value={hashtagInput}
                onChange={(e) => setHashtagInput(e.target.value)}
                placeholder="#indianreels #transitionreels"
                className={`${inputClass} font-mono`}
              />
            </label>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[#7C7C96] mr-1">Suggested:</span>
              {suggestedTags.map((tag) => {
                const alreadyAdded = currentParsedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => appendSuggestedTag(tag)}
                    className={`px-2 py-0.5 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                      alreadyAdded
                        ? 'border-[#242434] text-[#52526B] cursor-default'
                        : 'border-[#242434] text-[#B2B2C6] hover:border-[#00E5FF] hover:text-[#00E5FF]'
                    }`}
                  >
                    + #{tag}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-[#B2B2C6]">Notes / Vibe</span>
            <textarea
              rows={2}
              value={nostalgiaStory}
              onChange={(e) => setNostalgiaStory(e.target.value)}
              placeholder="What made this wave or transition iconic?"
              className="w-full p-3 text-sm bg-[#09090D] border border-[#242434] rounded-lg text-[#F5F5F7] placeholder:text-[#6E6E88] focus:outline-none focus:border-[#00E5FF]"
            />
          </label>

          {status === 'upcoming' && (
            <div className="space-y-2.5 pt-3 border-t border-dashed border-[#34344A]">
              <p className="text-xs font-semibold text-[#F5F5F7]">
                Optional Inclusion Criteria (for future review)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {FUTURE_CRITERIA_SUGGESTIONS.map((criterion) => {
                  const checked = selectedCriteria.includes(criterion);
                  return (
                    <label
                      key={criterion}
                      className={`flex items-start gap-2 p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#00E5FF]/50 bg-[#00E5FF]/10 text-[#F5F5F7]'
                          : 'border-[#242434] text-[#9A9AB2] hover:bg-[#1A1A27]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCriterion(criterion)}
                        className="mt-0.5 accent-[#00E5FF]"
                      />
                      <span>{criterion}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={customCriterion}
                  onChange={(e) => setCustomCriterion(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomCriterion();
                    }
                  }}
                  placeholder="Add custom criterion note…"
                  className="flex-1 h-9 px-3 text-xs bg-[#09090D] border border-[#242434] rounded-lg text-[#F5F5F7] focus:outline-none focus:border-[#00E5FF]"
                />
                <button
                  type="button"
                  onClick={addCustomCriterion}
                  className="inline-flex items-center gap-1 px-3 h-9 text-xs font-medium border border-[#242434] text-[#E4E4EE] rounded-lg hover:bg-[#1A1A27] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[#242434] flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#9A9AB2] hover:text-white rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isFetching}
              className="px-5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-[#FF2E7E] to-[#A855F7] hover:brightness-110 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {status === 'upcoming' ? 'Save Upcoming Trend' : 'Add to Archive'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

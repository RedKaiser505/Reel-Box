import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const VALID_CATEGORIES = [
  'Dance',
  'Glam & Fashion',
  'Folk Fusion',
  'Meme & Dialogue',
  'Aesthetic',
] as const;

const VALID_LANGUAGES = [
  'Hindi',
  'Punjabi',
  'Marathi',
  'Tamil',
  'Bengali',
  'Malayalam',
  'English',
  'English-India',
  'Urdu / Fusion',
] as const;

const VALID_TIERS = ['peak', 'smaller'] as const;
const VALID_ORIGINS = ['india', 'english-adapted'] as const;
const VALID_STATUSES = ['archived', 'upcoming'] as const;

type TrendLookupResponse = {
  title: string;
  audioTrack: string;
  artist: string;
  composerOrRemix?: string;
  popularFace: string;
  imageAlt: string;
  tier: (typeof VALID_TIERS)[number];
  origin: (typeof VALID_ORIGINS)[number];
  status: (typeof VALID_STATUSES)[number];
  indiaAdaptationNote?: string;
  peakDate: string;
  category: (typeof VALID_CATEGORIES)[number];
  language: (typeof VALID_LANGUAGES)[number];
  bpm: number;
  hookStyle: string;
  viralClip: {
    label: string;
    startTime: string;
    endTime: string;
    startPct: number;
    endPct: number;
    lyricOrCue: string;
  };
  hashtags: string[];
  nostalgiaStory: string;
  revisitQuery: string;
  faceSearchQuery: string;
  sources: Array<{ title?: string; url: string }>;
};

const TREND_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short catchy name of the Instagram Reels trend.' },
    audioTrack: { type: 'string', description: 'Exact song, remix, or viral sound title.' },
    artist: { type: 'string', description: 'Primary singer(s), artist, or sound creator.' },
    composerOrRemix: { type: 'string', description: 'Optional composer, movie, or remix credit.' },
    popularFace: {
      type: 'string',
      description: 'The main actress, singer, or viral creator most associated with the trend in India.',
    },
    imageAlt: {
      type: 'string',
      description: 'Concise visual description of the iconic trend look, styling, or dance moment (1 sentence, tasteful, editorial).',
    },
    tier: {
      type: 'string',
      enum: [...VALID_TIERS],
      description: '"peak" for massive mainstream viral waves in India, "smaller" for mid-sized or niche waves.',
    },
    origin: {
      type: 'string',
      enum: [...VALID_ORIGINS],
      description: '"english-adapted" if it is an English/global song adapted by Indian Reels creators, otherwise "india".',
    },
    status: {
      type: 'string',
      enum: [...VALID_STATUSES],
      description: '"archived" if the trend has already happened or is currently out, "upcoming" only if unreleased/2027+.',
    },
    indiaAdaptationNote: {
      type: 'string',
      description: 'If origin is "english-adapted", explain briefly how Indian creators localized the sound (e.g. saree transition, glam lipsync, hook step). Empty string otherwise.',
    },
    peakDate: {
      type: 'string',
      description: 'Peak month on Indian Instagram Reels formatted strictly as YYYY-MM.',
    },
    category: {
      type: 'string',
      enum: [...VALID_CATEGORIES],
    },
    language: {
      type: 'string',
      enum: [...VALID_LANGUAGES],
    },
    bpm: {
      type: 'number',
      description: 'Approximate song tempo in BPM (between 70 and 180).',
    },
    hookStyle: {
      type: 'string',
      description: 'Short description of the signature dance hook step, lipsync beat, or transition move.',
    },
    viralClip: {
      type: 'object',
      description: 'The specific part of the song that is most commonly clipped and reused on Instagram Reels.',
      properties: {
        label: {
          type: 'string',
          description: 'Short section name such as "Title Chorus", "Viral Chant", "Sped-Up Bridge", or "Beat Drop".',
        },
        startTime: {
          type: 'string',
          description: 'Approximate start timestamp in the official track formatted as MM:SS (e.g. "0:48").',
        },
        endTime: {
          type: 'string',
          description: 'Approximate end timestamp of the Reels clip formatted as MM:SS (e.g. "1:08").',
        },
        startPct: {
          type: 'number',
          description: 'Approximate start position of the clip as a percentage (0 to 90) of the full song length.',
        },
        endPct: {
          type: 'number',
          description: 'Approximate end position of the clip as a percentage (10 to 100) of the full song length.',
        },
        lyricOrCue: {
          type: 'string',
          description: 'Brief non-verbatim musical or hook cue describing the moment (max 10 words, do not quote long lyrics).',
        },
      },
      required: ['label', 'startTime', 'endTime', 'startPct', 'endPct', 'lyricOrCue'],
    },
    hashtags: {
      type: 'array',
      items: { type: 'string' },
      description: '4 to 6 popular Instagram hashtags without the leading # symbol, lowercase alphanumeric.',
    },
    nostalgiaStory: {
      type: 'string',
      description: '2 concise sentences explaining why this trend blew up and its vibe on Indian Instagram Reels.',
    },
    revisitQuery: {
      type: 'string',
      description: 'Short YouTube Shorts / video search query to revisit real clips of this trend in India.',
    },
    faceSearchQuery: {
      type: 'string',
      description: 'Short Google Images search query to see the iconic face/look of the trend.',
    },
  },
  required: [
    'title',
    'audioTrack',
    'artist',
    'popularFace',
    'imageAlt',
    'tier',
    'origin',
    'status',
    'peakDate',
    'category',
    'language',
    'bpm',
    'hookStyle',
    'viralClip',
    'hashtags',
    'nostalgiaStory',
    'revisitQuery',
    'faceSearchQuery',
  ],
};

function sanitizeHashtag(raw: string): string {
  return raw
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

function normalizePeakDate(raw: unknown, status: 'archived' | 'upcoming'): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(s)) return s;
  const yearOnly = s.match(/\b(202[0-9])\b/);
  if (yearOnly) return `${yearOnly[1]}-06`;
  return status === 'upcoming' ? '2027-02' : '2025-06';
}

function pickEnum<T extends readonly string[]>(
  value: unknown,
  allowed: T,
  fallback: T[number]
): T[number] {
  if (typeof value === 'string' && (allowed as readonly string[]).includes(value)) {
    return value as T[number];
  }
  return fallback;
}

function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const candidates: string[] = [trimmed];

  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch?.[1]) {
    candidates.unshift(fenceMatch[1].trim());
  }

  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    candidates.push(trimmed.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Try next candidate
    }
  }
  throw new Error('Could not parse structured trend data from the lookup response.');
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractSources(interaction: { steps?: Array<Record<string, unknown>> }): Array<{ title?: string; url: string }> {
  const seen = new Set<string>();
  const sources: Array<{ title?: string; url: string }> = [];

  for (const step of interaction.steps ?? []) {
    if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue;
    for (const block of step.content) {
      if (block?.type !== 'text' || !Array.isArray(block.annotations)) continue;
      for (const ann of block.annotations) {
        if (ann?.type === 'url_citation' && isSafeHttpUrl(ann.url) && !seen.has(ann.url)) {
          seen.add(ann.url);
          sources.push({
            url: ann.url,
            title: typeof ann.title === 'string' && ann.title.trim() ? ann.title.trim() : undefined,
          });
        }
      }
    }
  }
  return sources.slice(0, 6);
}

const app = express();
app.use(express.json({ limit: '64kb' }));

app.post('/api/trends/lookup', async (req: Request, res: Response) => {
  const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';

  if (rawQuery.length < 2) {
    res.status(400).json({ error: 'Enter a trend title, song name, or keyword (at least 2 characters).' });
    return;
  }
  if (rawQuery.length > 120) {
    res.status(400).json({ error: 'Query is too long. Keep it under 120 characters.' });
    return;
  }

  const ai = getAiClient();
  if (!ai) {
    res.status(500).json({ error: 'Server search service is not configured yet (missing GEMINI_API_KEY).' });
    return;
  }

  const todayIso = new Date().toISOString().slice(0, 10);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      tools: [{ type: 'google_search' }],
      system_instruction:
        `You are a music and Indian Instagram Reels trend archivist. Today's date is ${todayIso}. ` +
        'Use Google Search to verify accurate facts about the requested song, audio, meme, transition, or viral Reels trend (especially its popularity in India, artist, release/peak month, main female face/actress/creator if applicable, BPM, signature hook step or transition move, the most-used Reels clip timestamps/section of the song, and Instagram hashtags). ' +
        'For viralClip, identify the exact section of the official song most creators clip (approximate MM:SS startTime/endTime, startPct/endPct based on track length, short section label, and a brief musical/hook cue without quoting full copyrighted lyrics). ' +
        'If it is an English or global song/trend adapted by Indian creators, set origin to "english-adapted" and explain the Indian adaptation briefly in indiaAdaptationNote. ' +
        'Keep imageAlt tasteful and descriptive of the iconic visual styling or performance. ' +
        'Never invent fake facts; if an exact peak month is uncertain, use the verified release month.',
      input: `Research this Instagram Reels trend / song / keyword for an Indian Reels nostalgia archive and return the structured JSON details: "${rawQuery}"`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: TREND_SCHEMA,
      },
    });

    const outputText = typeof interaction.output_text === 'string' ? interaction.output_text : '';
    if (!outputText.trim()) {
      res.status(502).json({ error: 'No trend details were returned. Try a more specific song or trend name.' });
      return;
    }

    const parsed = extractJsonObject(outputText);

    const status = pickEnum(parsed.status, VALID_STATUSES, 'archived');
    const origin = pickEnum(parsed.origin, VALID_ORIGINS, 'india');
    const tier = pickEnum(parsed.tier, VALID_TIERS, 'smaller');
    const category = pickEnum(parsed.category, VALID_CATEGORIES, 'Dance');
    const language = pickEnum(
      parsed.language,
      VALID_LANGUAGES,
      origin === 'english-adapted' ? 'English' : 'Hindi'
    );

    const title = typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : rawQuery;
    const audioTrack =
      typeof parsed.audioTrack === 'string' && parsed.audioTrack.trim() ? parsed.audioTrack.trim() : title;
    const artist =
      typeof parsed.artist === 'string' && parsed.artist.trim() ? parsed.artist.trim() : 'Independent / Viral Audio';
    const composerOrRemix =
      typeof parsed.composerOrRemix === 'string' && parsed.composerOrRemix.trim()
        ? parsed.composerOrRemix.trim()
        : undefined;
    const popularFace =
      typeof parsed.popularFace === 'string' && parsed.popularFace.trim()
        ? parsed.popularFace.trim()
        : artist;
    const imageAlt =
      typeof parsed.imageAlt === 'string' && parsed.imageAlt.trim()
        ? parsed.imageAlt.trim()
        : `${popularFace} performing the viral ${title} ${category.toLowerCase()} trend on Instagram Reels`;
    const indiaAdaptationNote =
      origin === 'english-adapted' && typeof parsed.indiaAdaptationNote === 'string' && parsed.indiaAdaptationNote.trim()
        ? parsed.indiaAdaptationNote.trim()
        : undefined;

    const rawBpm = Number(parsed.bpm);
    const bpm = Number.isFinite(rawBpm) ? Math.max(70, Math.min(180, Math.round(rawBpm))) : 120;

    const hookStyle =
      typeof parsed.hookStyle === 'string' && parsed.hookStyle.trim()
        ? parsed.hookStyle.trim()
        : 'Viral hook step / transition';

    const rawClip =
      parsed.viralClip && typeof parsed.viralClip === 'object'
        ? (parsed.viralClip as Record<string, unknown>)
        : {};
    const timeRegex = /^\d{1,2}:\d{2}$/;
    const clipStartTime =
      typeof rawClip.startTime === 'string' && timeRegex.test(rawClip.startTime.trim())
        ? rawClip.startTime.trim()
        : '0:42';
    const clipEndTime =
      typeof rawClip.endTime === 'string' && timeRegex.test(rawClip.endTime.trim())
        ? rawClip.endTime.trim()
        : '1:02';
    const rawStartPct = Number(rawClip.startPct);
    const rawEndPct = Number(rawClip.endPct);
    const startPct = Number.isFinite(rawStartPct)
      ? Math.max(0, Math.min(88, Math.round(rawStartPct)))
      : 22;
    const endPct = Number.isFinite(rawEndPct)
      ? Math.max(startPct + 8, Math.min(100, Math.round(rawEndPct)))
      : Math.min(100, startPct + 14);
    const viralClip = {
      label:
        typeof rawClip.label === 'string' && rawClip.label.trim()
          ? rawClip.label.trim()
          : 'Main Hook Clip',
      startTime: clipStartTime,
      endTime: clipEndTime,
      startPct,
      endPct,
      lyricOrCue:
        typeof rawClip.lyricOrCue === 'string' && rawClip.lyricOrCue.trim()
          ? rawClip.lyricOrCue.trim()
          : hookStyle,
    };

    const rawTags = Array.isArray(parsed.hashtags) ? parsed.hashtags : [];
    const cleanedTags = Array.from(
      new Set(
        rawTags
          .map((t) => (typeof t === 'string' ? sanitizeHashtag(t) : ''))
          .filter((t) => t.length >= 2 && t.length <= 40)
      )
    ).slice(0, 6);

    const fallbackTag = sanitizeHashtag(title) || 'indianreels';
    const hashtags = cleanedTags.length > 0 ? cleanedTags : [fallbackTag, 'indianreels'];

    const nostalgiaStory =
      typeof parsed.nostalgiaStory === 'string' && parsed.nostalgiaStory.trim()
        ? parsed.nostalgiaStory.trim()
        : `Researched trend entry for "${title}" based on viral Instagram Reels audio activity in India.`;

    const revisitQuery =
      typeof parsed.revisitQuery === 'string' && parsed.revisitQuery.trim()
        ? parsed.revisitQuery.trim()
        : `${title} ${audioTrack} instagram reels india`;

    const faceSearchQuery =
      typeof parsed.faceSearchQuery === 'string' && parsed.faceSearchQuery.trim()
        ? parsed.faceSearchQuery.trim()
        : `${popularFace} ${title} viral reel look`;

    const sources = extractSources(interaction as unknown as { steps?: Array<Record<string, unknown>> });

    const payload: TrendLookupResponse = {
      title,
      audioTrack,
      artist,
      composerOrRemix,
      popularFace,
      imageAlt,
      tier,
      origin,
      status,
      indiaAdaptationNote,
      peakDate: normalizePeakDate(parsed.peakDate, status),
      category,
      language,
      bpm,
      hookStyle,
      viralClip,
      hashtags,
      nostalgiaStory,
      revisitQuery,
      faceSearchQuery,
      sources,
    };

    res.json(payload);
  } catch (err: unknown) {
    const statusCandidate =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: unknown }).status)
        : 500;
    const httpStatus =
      Number.isFinite(statusCandidate) && statusCandidate >= 400 && statusCandidate < 600
        ? statusCandidate
        : 500;

    const message =
      err instanceof Error && err.message
        ? err.message
        : 'Unable to fetch trend details right now.';

    console.error('[trends/lookup] error:', httpStatus, message);
    res.status(httpStatus).json({
      error:
        httpStatus === 429
          ? 'Rate limit reached while searching. Please wait a moment and try again.'
          : message,
    });
  }
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reels Vault India server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

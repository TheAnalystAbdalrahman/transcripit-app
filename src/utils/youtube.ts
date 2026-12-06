import type { Language, TranscriptSegment, VideoTranscript } from '@/types';
import { apiFetch, getApiBaseUrl } from '@src/services/apiBase';

const VIDEO_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

function isVideoId(value: string): boolean {
  return VIDEO_ID_PATTERN.test(value);
}

export function extractVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (isVideoId(trimmed)) return trimmed;

  let urlString = trimmed;
  if (!/^https?:\/\//i.test(urlString)) {
    urlString = `https://${urlString}`;
  }

  let url: URL;
  try {
    url = new URL(urlString);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./i, '').toLowerCase();

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]?.split('?')[0];
    return id && isVideoId(id) ? id : null;
  }

  const isYouTubeHost =
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host.endsWith('.youtube.com') ||
    host.endsWith('.youtube-nocookie.com');

  if (!isYouTubeHost) return null;

  const path = url.pathname;
  if (path === '/watch' || path.startsWith('/watch/')) {
    const v = url.searchParams.get('v');
    if (v && isVideoId(v)) return v;
  }

  const shortPath = path.match(
    /^\/(shorts|embed|v|live)\/([a-zA-Z0-9_-]{11})/
  );
  if (shortPath && isVideoId(shortPath[2])) return shortPath[2];

  return null;
}

export function isValidYouTubeUrl(url: string): boolean {
  return extractVideoId(url) !== null;
}

export function buildYouTubeUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

/**
 * API returns segment `start` / `duration` in milliseconds.
 * The player, useVideoSync, and timestamps use seconds.
 */
function normalizeSegmentsFromApi(
  segments: { start: number; duration: number; text: string }[]
): TranscriptSegment[] {
  return segments.map((s) => ({
    start: s.start / 1000,
    duration: s.duration / 1000,
    text: s.text,
  }));
}

async function fetchVideoMeta(videoId: string): Promise<{
  title: string;
  thumbnail: string;
}> {
  try {
    const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`
    );
    if (!res.ok) throw new Error('oEmbed failed');
    const json = (await res.json()) as {
      title?: string;
      thumbnail_url?: string;
    };
    return {
      title: json.title ?? `Video ${videoId}`,
      thumbnail:
        json.thumbnail_url ??
        `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    return {
      title: `Video ${videoId}`,
      thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    };
  }
}

/**
 * Fetch a transcript, treating `language` as a PREFERENCE rather than a demand.
 *
 * Captions exist per video, so a globally-configured language is frequently
 * absent — asking for `ar` on a video that has none used to fail outright and
 * leave the user with nothing. When the preferred track is unavailable this
 * retries once without a language, which returns the video's own default track.
 */
export async function fetchYouTubeTranscript(
  urlOrId: string,
  language = 'en'
): Promise<VideoTranscript> {
  const videoId =
    extractVideoId(urlOrId) ??
    (isVideoId(urlOrId.trim()) ? urlOrId.trim() : null);

  if (!videoId) throw new Error('Invalid YouTube URL');

  try {
    return await fetchTranscriptOnce(videoId, language);
  } catch (err) {
    if (language && isLanguageUnavailable(err)) {
      // Fall back to whatever track the video actually has.
      return await fetchTranscriptOnce(videoId, undefined);
    }
    throw err;
  }
}

/**
 * A failed transcript request, carrying the API's status and error code. Its
 * message is plain language for the error screen: never raw JSON or a bare
 * HTTP status.
 */
export class TranscriptLoadError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined
  ) {
    super(friendlyTranscriptError(status, code));
    this.name = 'TranscriptLoadError';
  }
}

function friendlyTranscriptError(status: number, code: string | undefined): string {
  switch (code) {
    case 'TRANSCRIPT_NOT_AVAILABLE':
      return "This video has no captions we can read. Try another video.";
    case 'VIDEO_UNAVAILABLE':
      return 'This video is private, removed or unavailable.';
    case 'INVALID_VIDEO_ID':
    case 'VALIDATION_ERROR':
      return "That doesn't look like a YouTube video link.";
    case 'RATE_LIMIT_EXCEEDED':
    case 'UPSTREAM_RATE_LIMITED':
      return 'Too many requests right now. Please wait a minute and try again.';
    case 'UPSTREAM_TIMEOUT':
      return 'YouTube took too long to respond. Please try again.';
  }
  if (status === 404) return "This video has no captions we can read. Try another video.";
  if (status === 429) return 'Too many requests right now. Please wait a minute and try again.';
  return "Something went wrong loading this transcript. Please try again.";
}

/** True when the failure is specifically "this video has no captions in that language". */
function isLanguageUnavailable(err: unknown): boolean {
  if (err instanceof TranscriptLoadError) {
    return err.code === 'TRANSCRIPT_NOT_AVAILABLE' || (err.code === undefined && err.status === 404);
  }
  // An empty track list (thrown below as "No captions available").
  return err instanceof Error && /no captions available/i.test(err.message);
}

async function fetchTranscriptOnce(
  videoId: string,
  language: string | undefined
): Promise<VideoTranscript> {
  const query = language ? `?lang=${encodeURIComponent(language)}` : '';
  // The API reads `lang`; sending `language` was silently ignored and always
  // returned the video's default caption track.
  const apiUrl = `${getApiBaseUrl()}/transcript/${videoId}${query}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const [response, meta] = await Promise.all([
      apiFetch(apiUrl, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
      }),
      fetchVideoMeta(videoId),
    ]);
    clearTimeout(timeoutId);

    if (!response.ok) {
      const envelope = (await response.json().catch(() => null)) as { error?: unknown } | null;
      const code = typeof envelope?.error === 'string' ? envelope.error : undefined;
      throw new TranscriptLoadError(response.status, code);
    }

    const body = (await response.json()) as {
      success?: boolean;
      message?: string;
      data?: {
        videoId?: string;
        segments?: { start: number; duration: number; text: string }[];
        title?: string;
        thumbnail?: string;
        duration?: string;
        language?: string;
        fullText?: string;
        cached?: boolean;
      };
    };

    if (!body.success || !body.data) {
      throw new Error(body.message || 'Server returned an error');
    }

    const data = body.data;

    if (!data.segments?.length) {
      throw new Error('No captions available for this video.');
    }

    const segments = normalizeSegmentsFromApi(data.segments);

    return {
      videoId: data.videoId ?? videoId,
      title: data.title ?? meta.title,
      thumbnail: data.thumbnail ?? meta.thumbnail,
      duration: data.duration ?? formatDuration(segments),
      // The API reports the track it actually returned. Only when it cannot is
      // the request echoed; with neither, "auto" lets translation detect it
      // instead of wrongly assuming English.
      language: data.language ?? language ?? 'auto',
      segments,
    };
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if (
      err &&
      typeof err === 'object' &&
      'name' in err &&
      (err as { name?: string }).name === 'AbortError'
    ) {
      throw new Error('The request timed out. Check your connection and try again.');
    }
    throw err;
  }
}

/**
 * Caption tracks actually available for a video.
 *
 * The app previously shipped a hardcoded five-language list, so it offered
 * languages a given video has no captions for and hid ones it does. This asks
 * the API, which reads the real track list off the watch page.
 *
 * Returns an empty array rather than throwing: the language picker is an
 * enhancement, and failing to populate it must not break transcript viewing.
 */
export async function fetchAvailableLanguages(videoId: string): Promise<Language[]> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await apiFetch(`${getApiBaseUrl()}/languages/${encodeURIComponent(videoId)}`, {
      signal: controller.signal,
    });
    if (!res.ok) return [];

    const body = (await res.json()) as {
      success?: boolean;
      data?: { languages?: { code?: unknown; name?: unknown }[] };
    };
    if (!body.success || !Array.isArray(body.data?.languages)) return [];

    const seen = new Set<string>();
    const languages: Language[] = [];
    for (const entry of body.data.languages) {
      if (typeof entry?.code !== 'string' || typeof entry?.name !== 'string') continue;
      // YouTube lists auto-generated tracks under the same code as the manual
      // one; keep the first (manual) and drop the duplicate.
      if (seen.has(entry.code)) continue;
      seen.add(entry.code);
      languages.push({ code: entry.code, name: entry.name });
    }
    return languages;
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

/** Total runtime label from segments whose times are in seconds. */
function formatDuration(segments: { start: number; duration: number }[]): string {
  if (!segments.length) return '0:00';
  const last = segments[segments.length - 1];
  const total = last.start + last.duration;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = Math.floor(total % 60);
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m}:${s.toString().padStart(2, '0')}`;
}

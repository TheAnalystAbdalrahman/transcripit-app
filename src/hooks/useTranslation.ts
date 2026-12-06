import { useState, useCallback, useEffect, useRef } from 'react';
import { apiFetch, getTranslateUrl } from '@src/services/apiBase';
import type { TranscriptSegment } from '@/types';

const TRANSLATE_TIMEOUT_MS = 120_000;

interface TranslateResponse {
  segments?: TranscriptSegment[];
}

function parseSegments(data: unknown): TranscriptSegment[] | null {
  if (!data || typeof data !== 'object') return null;
  const raw = data as TranslateResponse & { data?: TranslateResponse };
  const segments = raw.segments ?? raw.data?.segments;
  if (!Array.isArray(segments)) return null;
  return segments.map((s) => ({
    start: Number(s.start),
    duration: Number(s.duration),
    text: String(s.text ?? ''),
  }));
}

/**
 * Quota denials for signed-in users. The server's message says how much of the
 * monthly allowance is used and when it resets, which generic copy would hide.
 */
const QUOTA_CODES = new Set(['QUOTA_EXCEEDED', 'ENTITLEMENT_EXPIRED', 'NO_ENTITLEMENT']);

/** Plain-language copy for a failed translate response; never shows a status code. */
export function translationErrorMessage(status: number, body: unknown): string {
  const { error: code, message } =
    typeof body === 'object' && body !== null
      ? (body as { error?: unknown; message?: unknown })
      : {};

  if (typeof code === 'string' && QUOTA_CODES.has(code) && typeof message === 'string') {
    return message;
  }
  if (code === 'TRANSLATE_TIMEOUT' || status === 504) {
    return 'Translation took too long. Please try again.';
  }
  switch (status) {
    case 400:
      return 'Invalid translation request. Check your languages and try again.';
    case 429:
      return 'Too many translation requests. Please wait a minute and try again.';
    case 502:
    case 503:
      return 'Translation is temporarily unavailable. Please try again later.';
    default:
      return 'Translation failed. Please try again.';
  }
}

interface UseTranslationReturn {
  isTranslating: boolean;
  isTranslated: boolean;
  translatedSegments: TranscriptSegment[];
  translationError: string | null;
  targetLanguage: string | null;
  translate: (
    videoId: string,
    segments: TranscriptSegment[],
    sourceLang: string,
    targetLang: string
  ) => Promise<void>;
  showOriginal: () => void;
  clearError: () => void;
  resetTranslation: () => void;
}

export function useTranslation(): UseTranslationReturn {
  const [isTranslating, setIsTranslating] = useState(false);
  const [isTranslated, setIsTranslated] = useState(false);
  const [translatedSegments, setTranslatedSegments] = useState<TranscriptSegment[]>([]);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<string | null>(null);

  // The request in flight, if any. A new translation, a reset (language or
  // video changed) or unmounting aborts it, and an aborted request writes
  // nothing, so a late reply can never land on a different transcript.
  const inFlight = useRef<AbortController | null>(null);

  const cancelInFlight = useCallback(() => {
    inFlight.current?.abort();
    inFlight.current = null;
  }, []);

  useEffect(() => cancelInFlight, [cancelInFlight]);

  const clearError = useCallback(() => setTranslationError(null), []);

  const resetTranslation = useCallback(() => {
    cancelInFlight();
    setIsTranslating(false);
    setIsTranslated(false);
    setTranslatedSegments([]);
    setTranslationError(null);
    setTargetLanguage(null);
  }, [cancelInFlight]);

  const showOriginal = useCallback(() => {
    setIsTranslated(false);
  }, []);

  const translate = useCallback(
    async (
      videoId: string,
      segments: TranscriptSegment[],
      sourceLang: string,
      targetLang: string
    ) => {
      if (targetLang === sourceLang) {
        setTranslationError('Choose a different language than the transcript language.');
        return;
      }
      cancelInFlight();
      setIsTranslating(true);
      setTranslationError(null);
      const controller = new AbortController();
      inFlight.current = controller;
      const isCurrent = () => inFlight.current === controller;
      let timedOut = false;
      const timeoutId = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, TRANSLATE_TIMEOUT_MS);
      try {
        const res = await apiFetch(getTranslateUrl(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          // Field names must stay camelCase and videoId must be present:
          // the API validates videoId/sourceLang/targetLang and rejects the
          // whole request with a 400 otherwise.
          body: JSON.stringify({
            videoId,
            segments,
            sourceLang,
            targetLang,
          }),
        });
        clearTimeout(timeoutId);

        const data: unknown = await res.json().catch(() => ({}));
        if (!isCurrent()) return;
        if (!res.ok) {
          setTranslationError(translationErrorMessage(res.status, data));
          return;
        }

        const parsed = parseSegments(data);
        if (!parsed || parsed.length === 0) {
          setTranslationError('Invalid response from translation service.');
          return;
        }

        setTranslatedSegments(parsed);
        setTargetLanguage(targetLang);
        setIsTranslated(true);
      } catch (e) {
        clearTimeout(timeoutId);
        // Cancelled on purpose (reset, a newer request, unmount): stay silent.
        if (!isCurrent() && !timedOut) return;
        if (e instanceof Error && e.name === 'AbortError') {
          setTranslationError('Translation took too long. Please try again.');
          return;
        }
        const isNetwork =
          e instanceof TypeError ||
          (e instanceof Error &&
            (/network|fetch|Failed to fetch/i.test(e.message) ||
              e.message === 'Network request failed'));
        if (isNetwork) {
          setTranslationError('Network error. Check your connection and try again.');
          return;
        }
        const msg = e instanceof Error ? e.message : 'Translation failed';
        setTranslationError(msg);
      } finally {
        if (isCurrent()) {
          inFlight.current = null;
          setIsTranslating(false);
        }
      }
    },
    [cancelInFlight]
  );

  return {
    isTranslating,
    isTranslated,
    translatedSegments,
    translationError,
    targetLanguage,
    translate,
    showOriginal,
    clearError,
    resetTranslation,
  };
}

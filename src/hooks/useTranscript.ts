import { useState, useCallback, useEffect, useRef } from 'react';
import { fetchAvailableLanguages, fetchYouTubeTranscript } from '@src/utils/youtube';
import type { VideoTranscript, Language } from '@/types';

interface UseTranscriptReturn {
  transcript: VideoTranscript | null;
  languages: Language[];
  loading: boolean;
  error: string | null;
  fetchTranscript: (url: string, language?: string) => Promise<void>;
  fetchLanguages: (videoId: string) => Promise<void>;
  clearError: () => void;
}

/**
 * Shown only until the real track list arrives from the API, and if that request
 * fails. English alone, because it is the one track we can reasonably assume;
 * the previous five-language list caused the picker to offer languages a video
 * had no captions for.
 */
const DEFAULT_LANGS: Language[] = [{ code: 'en', name: 'English' }];

/**
 * Turn a thrown value into something worth showing a user. React Native reports
 * a failed request as a bare "Network request failed", which was previously
 * surfaced verbatim on this path.
 */
function messageFor(e: unknown): string {
  if (e instanceof Error) {
    const isNetwork =
      e instanceof TypeError ||
      /network|fetch|Failed to fetch/i.test(e.message) ||
      e.message === 'Network request failed';
    if (isNetwork) return 'No connection. Check your network and try again.';
    return e.message;
  }
  return 'Failed to load transcript';
}

export function useTranscript(): UseTranscriptReturn {
  const [transcript, setTranscript] = useState<VideoTranscript | null>(null);
  const [languages, setLanguages] = useState<Language[]>(DEFAULT_LANGS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Every fetch takes a ticket; only the latest may write state. Switching
  // language twice quickly must end on the last choice, whichever reply is last.
  const latestRequest = useRef(0);
  const latestLanguagesFor = useRef<string | null>(null);

  useEffect(
    () => () => {
      // Unmounted: nothing in flight may write state any more.
      latestRequest.current += 1;
      latestLanguagesFor.current = null;
    },
    []
  );

  const fetchTranscript = useCallback(async (url: string, language?: string) => {
    const ticket = ++latestRequest.current;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchYouTubeTranscript(url, language ?? 'en');
      if (ticket !== latestRequest.current) return;
      setTranscript(data);
    } catch (e) {
      // A superseded request failing says nothing about the current one.
      if (ticket !== latestRequest.current) return;
      setError(messageFor(e));
      setTranscript(null);
      throw e;
    } finally {
      if (ticket === latestRequest.current) setLoading(false);
    }
  }, []);

  const fetchLanguages = useCallback(async (videoId: string) => {
    latestLanguagesFor.current = videoId;
    const available = await fetchAvailableLanguages(videoId);
    if (latestLanguagesFor.current !== videoId) return;
    // fetchAvailableLanguages resolves to [] on any failure, so keep the default
    // rather than emptying a picker the user may already have open.
    if (available.length > 0) setLanguages(available);
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return {
    transcript,
    languages,
    loading,
    error,
    fetchTranscript,
    fetchLanguages,
    clearError,
  };
}

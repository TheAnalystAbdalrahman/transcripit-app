import { useState, useCallback } from 'react';
import { fetchYouTubeTranscript } from '@src/utils/youtube';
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

const FALLBACK_LANGS: Language[] = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'ar', name: 'Arabic' },
];

export function useTranscript(): UseTranscriptReturn {
  const [transcript, setTranscript] = useState<VideoTranscript | null>(null);
  const [languages] = useState<Language[]>(FALLBACK_LANGS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTranscript = useCallback(
    async (url: string, language?: string) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchYouTubeTranscript(url, language ?? 'en');
        setTranscript(data);
      } catch (e) {
        const msg = e instanceof Error ? e.message : 'Failed to load transcript';
        setError(msg);
        setTranscript(null);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const fetchLanguages = useCallback(async () => {
    /* Client-side timedtext does not expose track list; keep defaults */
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

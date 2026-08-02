import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import TrackPlayer, {
  Event,
  State,
  useTrackPlayerEvents,
} from 'react-native-track-player';
import { getApiBaseUrl } from '@src/services/apiBase';
import { setupPlayer } from '@src/services/audioPlayer';

export type AudioState = {
  isReady: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  position: number;
  duration: number;
  currentVideoId: string | null;
  currentTitle: string | null;
  currentThumbnail: string | null;
  error: string | null;
};

export type AudioContextValue = AudioState & {
  loadAndPlay: (videoId: string, title: string, thumbnail: string) => Promise<void>;
  play: () => Promise<void>;
  pause: () => Promise<void>;
  stop: () => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  skipBack: () => Promise<void>;
  skipForward: () => Promise<void>;
  isCurrentVideo: (videoId: string) => boolean;
  clearError: () => void;
};

const AudioContext = createContext<AudioContextValue | null>(null);

const SKIP_SEC = 15;

function friendlyHttpError(status: number): string {
  if (status === 403) return 'Audio not available in your region';
  if (status === 404) return 'Audio not available for this video';
  return 'Could not load audio. Please try again.';
}

/** Pick the first non-empty stream URL from the key names the API may use. */
function firstUrlLike(obj: Record<string, unknown>): string | null {
  for (const key of ['url', 'audioUrl', 'streamUrl', 'src'] as const) {
    const value = obj[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return null;
}

async function fetchAudioStreamUrl(videoId: string): Promise<string> {
  const url = `${getApiBaseUrl()}/audio/${encodeURIComponent(videoId)}`;
  const res = await fetch(url);

  if (res.status === 403) {
    throw new Error('Audio not available in your region');
  }
  if (res.status === 404) {
    throw new Error('Audio not available for this video');
  }
  if (!res.ok) {
    throw new Error(friendlyHttpError(res.status));
  }

  const ct = res.headers.get('content-type') ?? '';
  if (ct.includes('application/json')) {
    const body = (await res.json()) as Record<string, unknown>;
    // The API wraps every payload as { success, data }, so the stream URL lives
    // at data.url. Only checking the top level always missed it.
    const inner =
      body.data && typeof body.data === 'object'
        ? (body.data as Record<string, unknown>)
        : body;
    const stream = firstUrlLike(inner) ?? firstUrlLike(body);
    if (stream) return stream;
    throw new Error('Could not load audio. Please try again.');
  }

  const text = (await res.text()).trim();
  if (text.startsWith('http')) return text;
  throw new Error('Could not load audio. Please try again.');
}

async function safeReset(): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    await TrackPlayer.reset();
  } catch {
    /* noop */
  }
}

function TrackPlayerEventBridge({
  setPosition,
  setDuration,
  setIsPlaying,
  setError,
}: {
  setPosition: (n: number) => void;
  setDuration: (n: number) => void;
  setIsPlaying: (v: boolean) => void;
  setError: (msg: string | null) => void;
}) {
  useTrackPlayerEvents([Event.PlaybackProgressUpdated], (e) => {
    setPosition(e.position);
    setDuration(e.duration);
  });

  useTrackPlayerEvents([Event.PlaybackState], (evt) => {
    setIsPlaying(evt.state === State.Playing);
  });

  useTrackPlayerEvents([Event.PlaybackError], (e) => {
    setError(e.message || 'Playback error');
  });

  return null;
}

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const [isReady, setIsReady] = useState(Platform.OS === 'web');
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadTargetId, setLoadTargetId] = useState<string | null>(null);
  const [currentVideoId, setCurrentVideoId] = useState<string | null>(null);
  const [currentTitle, setCurrentTitle] = useState<string | null>(null);
  const [currentThumbnail, setCurrentThumbnail] = useState<string | null>(null);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    void (async () => {
      const ok = await setupPlayer();
      setIsReady(ok);
    })();
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    const sync = () => {
      void TrackPlayer.getPlaybackState()
        .then((s) => {
          setIsPlaying(s.state === State.Playing);
        })
        .catch(() => {});
      void TrackPlayer.getProgress()
        .then((p) => {
          setPosition(p.position);
          setDuration(p.duration);
        })
        .catch(() => {});
    };

    sync();

    const subActive = TrackPlayer.addEventListener(
      Event.PlaybackActiveTrackChanged,
      ({ track }) => {
        if (!track) {
          setCurrentVideoId(null);
          setCurrentTitle(null);
          setCurrentThumbnail(null);
          setPosition(0);
          setDuration(0);
          setIsPlaying(false);
        }
      }
    );

    const appSub = AppState.addEventListener('change', (next) => {
      if (next === 'active') sync();
    });

    return () => {
      subActive.remove();
      appSub.remove();
    };
  }, []);

  const loadAndPlay = useCallback(
    async (videoId: string, title: string, thumbnail: string) => {
      if (Platform.OS === 'web') return;

      setIsLoading(true);
      setError(null);
      setLoadTargetId(videoId);

      try {
        const streamUrl = await fetchAudioStreamUrl(videoId);
        await safeReset();
        await TrackPlayer.add({
          id: videoId,
          url: streamUrl,
          title: title || 'TranscripIt',
          artist: 'TranscripIt',
          artwork: thumbnail || undefined,
        });
        await TrackPlayer.play();
        setIsLoading(false);
        setIsPlaying(true);
        setCurrentVideoId(videoId);
        setCurrentTitle(title || null);
        setCurrentThumbnail(thumbnail || null);
        setLoadTargetId(null);
      } catch (e) {
        const message =
          e instanceof Error ? e.message : 'Could not load audio. Please try again.';
        setError(message);
        await safeReset();
        setCurrentVideoId(null);
        setCurrentTitle(null);
        setCurrentThumbnail(null);
        setPosition(0);
        setDuration(0);
        setIsPlaying(false);
        setIsLoading(false);
        setLoadTargetId(null);
      }
    },
    []
  );

  const play = useCallback(async () => {
    if (Platform.OS === 'web') return;
    try {
      await TrackPlayer.play();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not play audio';
      setError(message);
    }
  }, []);

  const pause = useCallback(async () => {
    if (Platform.OS === 'web') return;
    try {
      await TrackPlayer.pause();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not pause audio';
      setError(message);
    }
  }, []);

  const seekTo = useCallback(async (seconds: number) => {
    if (Platform.OS === 'web') return;
    try {
      await TrackPlayer.seekTo(Math.max(0, seconds));
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not seek';
      setError(message);
    }
  }, []);

  const skipBack = useCallback(async () => {
    if (Platform.OS === 'web') return;
    try {
      const { position: pos } = await TrackPlayer.getProgress();
      await TrackPlayer.seekTo(Math.max(0, pos - SKIP_SEC));
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not skip back';
      setError(message);
    }
  }, []);

  const skipForward = useCallback(async () => {
    if (Platform.OS === 'web') return;
    try {
      const { position: pos, duration: dur } = await TrackPlayer.getProgress();
      const next = pos + SKIP_SEC;
      await TrackPlayer.seekTo(dur > 0 ? Math.min(next, dur) : next);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not skip forward';
      setError(message);
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const stop = useCallback(async () => {
    if (Platform.OS === 'web') return;
    setError(null);
    try {
      await safeReset();
      setCurrentVideoId(null);
      setCurrentTitle(null);
      setCurrentThumbnail(null);
      setLoadTargetId(null);
      setPosition(0);
      setDuration(0);
      setIsPlaying(false);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not stop playback';
      setError(message);
    }
  }, []);

  const isCurrentVideo = useCallback(
    (videoId: string) =>
      currentVideoId === videoId || loadTargetId === videoId,
    [currentVideoId, loadTargetId]
  );

  const value = useMemo(
    (): AudioContextValue => ({
      isReady,
      isPlaying,
      isLoading,
      position,
      duration,
      currentVideoId,
      currentTitle,
      currentThumbnail,
      error,
      loadAndPlay,
      play,
      pause,
      stop,
      seekTo,
      skipBack,
      skipForward,
      isCurrentVideo,
      clearError,
    }),
    [
      isReady,
      isPlaying,
      isLoading,
      position,
      duration,
      currentVideoId,
      currentTitle,
      currentThumbnail,
      error,
      loadAndPlay,
      play,
      pause,
      stop,
      seekTo,
      skipBack,
      skipForward,
      isCurrentVideo,
      clearError,
    ]
  );

  return (
    <AudioContext.Provider value={value}>
      {Platform.OS !== 'web' && (
        <TrackPlayerEventBridge
          setPosition={setPosition}
          setDuration={setDuration}
          setIsPlaying={setIsPlaying}
          setError={setError}
        />
      )}
      {children}
    </AudioContext.Provider>
  );
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioContext);
  if (!ctx) {
    throw new Error('useAudio must be used within AudioProvider');
  }
  return ctx;
}

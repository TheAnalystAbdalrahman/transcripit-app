import { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';

interface VideoPlayerProps {
  videoId: string;
  onTimeUpdate?: (time: number) => void;
  playerRef?: React.MutableRefObject<any>;
}

const EMBED_ORIGIN = 'https://www.youtube.com';

/**
 * Web build of the player. react-native-youtube-iframe needs a WebView shim
 * on web that isn't installed, so here the official embed iframe is used
 * directly and driven through the IFrame API's postMessage protocol.
 *
 * `playerRef.current` exposes the same `seekTo` / `getCurrentTime` the native
 * player ref has, so useVideoSync works unchanged.
 */
export function VideoPlayer({ videoId, onTimeUpdate, playerRef }: VideoPlayerProps) {
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const timeRef = useRef(0);
  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;

  useEffect(() => {
    timeRef.current = 0;
    const post = (message: object) =>
      frameRef.current?.contentWindow?.postMessage(JSON.stringify(message), EMBED_ORIGIN);

    if (playerRef) {
      playerRef.current = {
        seekTo: (seconds: number) =>
          post({ event: 'command', func: 'seekTo', args: [seconds, true] }),
        getCurrentTime: async () => timeRef.current,
      };
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== EMBED_ORIGIN || event.source !== frameRef.current?.contentWindow) {
        return;
      }
      let data: { event?: string; info?: { currentTime?: unknown } };
      try {
        data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
      } catch {
        return;
      }
      const time = data?.info?.currentTime;
      if (data?.event === 'infoDelivery' && typeof time === 'number') {
        timeRef.current = time;
        onTimeUpdateRef.current?.(time);
      }
    };
    window.addEventListener('message', onMessage);

    // The embed only starts sending infoDelivery events after it is told
    // someone is listening; it ignores the message until it has loaded.
    const frame = frameRef.current;
    const startListening = () => post({ event: 'listening', id: videoId });
    frame?.addEventListener('load', startListening);

    return () => {
      window.removeEventListener('message', onMessage);
      frame?.removeEventListener('load', startListening);
    };
  }, [videoId, playerRef]);

  const params = new URLSearchParams({
    enablejsapi: '1',
    playsinline: '1',
    rel: '0',
    origin: typeof window !== 'undefined' ? window.location.origin : '',
  });

  return (
    <View style={styles.wrap}>
      <iframe
        ref={frameRef}
        title="YouTube video player"
        src={`${EMBED_ORIGIN}/embed/${encodeURIComponent(videoId)}?${params}`}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        style={{ border: 0, width: '100%', height: '100%' }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000000',
  },
});

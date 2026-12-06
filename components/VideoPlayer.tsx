import { View, ActivityIndicator, StyleSheet } from 'react-native';
import YoutubePlayer, { type YoutubeIframeRef } from 'react-native-youtube-iframe';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useTheme } from '@src/theme/ThemeContext';

/**
 * How often the playback position is read while playing. The player has no
 * progress event, so the time has to be polled; 250 ms keeps the highlighted
 * line within a quarter second of the audio without flooding the bridge.
 */
const POLL_INTERVAL_MS = 250;

interface VideoPlayerProps {
  videoId: string;
  onTimeUpdate?: (time: number) => void;
  playerRef?: React.MutableRefObject<YoutubeIframeRef | null>;
}

export function VideoPlayer({
  videoId,
  onTimeUpdate,
  playerRef,
}: VideoPlayerProps) {
  const { colors } = useTheme();
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  // The frame is full-width 16:9; the player needs explicit pixel sizes, so
  // they come from the measured frame rather than a fixed 220 pt height.
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const ownRef = useRef<YoutubeIframeRef | null>(null);
  const ref = playerRef ?? ownRef;

  // Latest callback without restarting the timer when the parent re-renders.
  const onTimeUpdateRef = useRef(onTimeUpdate);
  onTimeUpdateRef.current = onTimeUpdate;

  const readTime = useCallback(() => {
    ref.current
      ?.getCurrentTime()
      .then((time) => {
        if (Number.isFinite(time)) onTimeUpdateRef.current?.(time);
      })
      .catch(() => {
        // The player can be torn down between the tick and the reply; the next
        // tick (or the next play) reads again.
      });
  }, [ref]);

  const handleStateChange = useCallback(
    (state: string) => {
      if (state === 'playing' || state === 'paused') {
        setIsReady(true);
      }
      setIsPlaying(state === 'playing');
      // One read on any change, so pausing or seeking lands on the exact spot.
      readTime();
    },
    [readTime]
  );

  useEffect(() => {
    if (!isPlaying) return;
    readTime();
    const timer = setInterval(readTime, POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [isPlaying, readTime]);

  return (
    <View style={[styles.wrap, { backgroundColor: colors.media }]}>
      {!isReady && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      )}
      <View
        style={StyleSheet.absoluteFill}
        onLayout={(e) => {
          const { width, height } = e.nativeEvent.layout;
          setFrame((prev) =>
            prev.width === width && prev.height === height ? prev : { width, height }
          );
        }}
      >
        {frame.width > 0 ? (
          <YoutubePlayer
            ref={ref}
            width={frame.width}
            height={frame.height}
            videoId={videoId}
            onChangeState={handleStateChange}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    aspectRatio: 16 / 9,
  },
  // Sits above the iframe until the player reports playing/paused. Kept absolute
  // so it does not affect the wrapper's aspect-ratio layout.
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
});

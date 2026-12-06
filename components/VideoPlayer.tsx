import { View, ActivityIndicator, StyleSheet } from 'react-native';
import YoutubePlayer from 'react-native-youtube-iframe';
import { useState, useCallback } from 'react';
import { useTheme } from '@src/theme/ThemeContext';

interface VideoPlayerProps {
  videoId: string;
  onTimeUpdate?: (time: number) => void;
  playerRef?: React.MutableRefObject<any>;
}

export function VideoPlayer({
  videoId,
  onTimeUpdate,
  playerRef,
}: VideoPlayerProps) {
  const { colors } = useTheme();
  const [isReady, setIsReady] = useState(false);

  const handleStateChange = useCallback(
    (state: string) => {
      if (state === 'playing' || state === 'paused') {
        setIsReady(true);
      }
    },
    []
  );

  return (
    <View style={[styles.wrap, { backgroundColor: colors.media }]}>
      {!isReady && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      )}
      <YoutubePlayer
        ref={playerRef}
        height={220}
        videoId={videoId}
        onChangeState={handleStateChange}
        onProgress={(event: { currentTime: number }) => {
          if (onTimeUpdate) {
            onTimeUpdate(event.currentTime);
          }
        }}
      />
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

import { View, ActivityIndicator } from 'react-native';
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
    <View className="w-full aspect-video bg-black">
      {!isReady && (
        <View className="absolute inset-0 items-center justify-center">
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

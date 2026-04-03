import { View, Animated } from 'react-native';
import { useTheme } from '@src/theme/ThemeContext';
import { useEffect, useRef } from 'react';

/** Shimmer placeholders for video thumbnail area and title while metadata loads. */
export function VideoMetadataSkeleton() {
  const { isDark } = useTheme();
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.9,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <View className="px-4 pb-3">
      <Animated.View
        style={{ opacity }}
        className={`w-full aspect-video rounded-xl ${
          isDark ? 'bg-surface-highlight' : 'bg-gray-200'
        }`}
      />
      <View className="mt-4">
        <Animated.View
          style={{ opacity }}
          className={`h-5 rounded-lg mb-2 ${
            isDark ? 'bg-surface-highlight' : 'bg-gray-200'
          }`}
        />
        <Animated.View
          style={{ opacity, width: '92%' }}
          className={`h-5 rounded-lg ${isDark ? 'bg-surface-highlight' : 'bg-gray-200'}`}
        />
      </View>
    </View>
  );
}

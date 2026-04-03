import { View, Animated } from 'react-native';
import { useTheme } from '@src/theme/ThemeContext';
import { useEffect, useRef } from 'react';

export function LoadingSkeleton() {
  const { isDark } = useTheme();
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <View className="px-4">
      {[1, 2, 3, 4, 5].map((item) => (
        <Animated.View
          key={item}
          style={{ opacity }}
          className={`flex-row mb-4 p-4 rounded-xl ${
            isDark ? 'bg-surface-elevated' : 'bg-gray-100'
          }`}
        >
          <View
            className={`w-16 h-12 rounded-md ${
              isDark ? 'bg-surface-highlight' : 'bg-gray-200'
            }`}
          />
          <View className="flex-1 ml-3">
            <View
              className={`h-4 rounded mb-2 ${
                isDark ? 'bg-surface-highlight' : 'bg-gray-200'
              }`}
              style={{ width: '90%' }}
            />
            <View
              className={`h-4 rounded ${
                isDark ? 'bg-surface-highlight' : 'bg-gray-200'
              }`}
              style={{ width: '60%' }}
            />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

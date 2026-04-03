import { useEffect } from 'react';
import { useAnimatedStyle, useSharedValue, withTiming, interpolateColor } from 'react-native-reanimated';
import { tokens } from './tokens';
import { useTheme } from './ThemeContext';

/**
 * Animates root/screen background between dark and light tokens (350ms).
 */
export function useAnimatedScreenBackground() {
  const { isDark, mode } = useTheme();
  const progress = useSharedValue(isDark ? 0 : 1);

  useEffect(() => {
    progress.value = withTiming(mode === 'light' ? 1 : 0, { duration: 350 });
  }, [mode, progress]);

  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [tokens.dark.colors.background, tokens.light.colors.background]
    ),
  }));
}

export function useAnimatedSurfaceElevated() {
  const { mode } = useTheme();
  const progress = useSharedValue(mode === 'light' ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(mode === 'light' ? 1 : 0, { duration: 350 });
  }, [mode, progress]);

  return useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      progress.value,
      [0, 1],
      [tokens.dark.colors.surfaceElevated, tokens.light.colors.surfaceElevated]
    ),
  }));
}

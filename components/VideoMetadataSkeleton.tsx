import { View, Animated, StyleSheet } from 'react-native';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

/** Shimmer placeholders for video thumbnail area and title while metadata loads. */
export function VideoMetadataSkeleton() {
  const { colors } = useTheme();
  const opacity = useRef(new Animated.Value(0.35)).current;
  // React Native's Animated ignores the system Reduce Motion setting, so the
  // shimmer checks it here and stays a static placeholder when it is on.
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(0.6);
      return;
    }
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
  }, [opacity, reduceMotion]);

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.thumb, { opacity, backgroundColor: colors.border }]} />
      <View style={styles.titleBlock}>
        <Animated.View
          style={[styles.line, styles.lineGap, { opacity, backgroundColor: colors.border }]}
        />
        <Animated.View
          style={[styles.line, { opacity, backgroundColor: colors.border, width: '92%' }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: layout.spacing.md,
    paddingBottom: layout.spacing.md - 4,
  },
  thumb: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: layout.radius.md,
  },
  titleBlock: {
    marginTop: layout.spacing.md,
  },
  line: {
    height: 20,
    borderRadius: layout.radius.sm,
  },
  lineGap: {
    marginBottom: layout.spacing.sm,
  },
});

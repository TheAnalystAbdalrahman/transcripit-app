import { useEffect } from 'react';
import { View, StyleSheet, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

/**
 * Line widths for each placeholder row. Mixed one- and two-line rows read as
 * transcript text rather than a uniform grid.
 */
const ROWS: DimensionValue[][] = [
  ['92%', '58%'],
  ['84%'],
  ['96%', '71%'],
  ['66%'],
  ['88%', '44%'],
  ['79%'],
  ['94%', '63%'],
  ['72%'],
];

/**
 * Placeholder for the transcript list. Each row has the same shape and spacing
 * as a TranscriptView row (timestamp chip, then text lines on the 25 pt reading
 * line height), so nothing jumps when the transcript arrives.
 */
export function LoadingSkeleton() {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    if (reduceMotion) {
      opacity.value = 0.6;
      return;
    }
    opacity.value = 0.35;
    opacity.value = withRepeat(
      withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
    return () => cancelAnimation(opacity);
  }, [opacity, reduceMotion]);

  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View
      style={styles.wrap}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading transcript"
    >
      {ROWS.map((lines, i) => (
        <Animated.View key={i} style={[styles.row, pulse]}>
          <View style={[styles.chip, { backgroundColor: colors.timestampBg }]} />
          <View style={styles.textCol}>
            {lines.map((width, j) => (
              <View key={j} style={styles.lineBox}>
                <View style={[styles.line, { width, backgroundColor: colors.border }]} />
              </View>
            ))}
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

// Mirrors TranscriptView's row and segmentText metrics and TimestampChip's size.
const LINE_HEIGHT = 25;

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    padding: layout.spacing.md,
    gap: layout.spacing.sm,
    alignItems: 'flex-start',
  },
  chip: {
    width: 46,
    height: 20,
    borderRadius: 6,
  },
  textCol: {
    flex: 1,
  },
  lineBox: {
    height: LINE_HEIGHT,
    justifyContent: 'center',
  },
  line: {
    height: 12,
    borderRadius: 6,
  },
});

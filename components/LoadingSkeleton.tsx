import { View, Animated, StyleSheet } from 'react-native';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

const ROWS = [1, 2, 3, 4, 5];

/**
 * Shimmer placeholders for transcript rows.
 *
 * Styled from theme tokens rather than Tailwind classes: NativeWind was removed
 * because react-native-css-interop hard-requires Reanimated 4's worklets plugin,
 * which is incompatible with the old React Native architecture this app targets.
 * surfaceElevated/border give the same subtle contrast in both colour schemes
 * without branching on isDark.
 */
export function LoadingSkeleton() {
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
  }, [opacity, reduceMotion]);

  return (
    <View style={styles.wrap}>
      {ROWS.map((item) => (
        <Animated.View
          key={item}
          style={[styles.row, { opacity, backgroundColor: colors.surfaceElevated }]}
        >
          <View style={[styles.thumb, { backgroundColor: colors.border }]} />
          <View style={styles.textCol}>
            <View
              style={[styles.line, styles.lineGap, { backgroundColor: colors.border, width: '90%' }]}
            />
            <View style={[styles.line, { backgroundColor: colors.border, width: '60%' }]} />
          </View>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: layout.spacing.md,
  },
  row: {
    flexDirection: 'row',
    marginBottom: layout.spacing.md,
    padding: layout.spacing.md,
    borderRadius: layout.radius.md,
  },
  thumb: {
    width: 64,
    height: 48,
    borderRadius: layout.radius.sm,
  },
  textCol: {
    flex: 1,
    marginLeft: layout.spacing.md - 4,
  },
  line: {
    height: 16,
    borderRadius: 4,
  },
  lineGap: {
    marginBottom: layout.spacing.sm,
  },
});

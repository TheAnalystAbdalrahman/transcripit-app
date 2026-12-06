import { useEffect, useRef, useState, useCallback } from 'react';
import { StyleSheet, Text } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { CheckCircle2 } from 'lucide-react-native';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { useAnnounce } from '@src/hooks/useAnnounce';

const VISIBLE_MS = 2000;

/**
 * State for a short confirmation toast. `show` restarts the timer, so tapping
 * Copy twice keeps the toast up instead of flickering it.
 */
export function useToast() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const show = useCallback((text: string) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(null), VISIBLE_MS);
  }, []);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  return { message, show };
}

interface ToastProps {
  message: string | null;
  /** Distance from the bottom of the parent, e.g. the safe-area inset. */
  bottomOffset?: number;
}

/** A non-interactive confirmation pill, also read out by screen readers. */
export function Toast({ message, bottomOffset = 0 }: ToastProps) {
  const { colors } = useTheme();
  useAnnounce(message);

  if (!message) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(150)}
      exiting={FadeOut.duration(150)}
      pointerEvents="none"
      style={[
        styles.wrap,
        {
          bottom: bottomOffset + layout.spacing.lg,
          backgroundColor: colors.surfaceElevated,
          borderColor: colors.border,
        },
      ]}
    >
      <CheckCircle2 size={16} color={colors.success} strokeWidth={2.2} />
      <Text style={[styles.text, { color: colors.textPrimary, fontFamily: layout.font.body }]}>
        {message}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.sm,
    paddingHorizontal: layout.spacing.md,
    paddingVertical: layout.spacing.sm + 2,
    borderRadius: layout.radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
  },
  text: {
    fontSize: 14,
  },
});

import { useEffect } from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  View,
  ActivityIndicator,
  Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

const STROKE = 1.8;

export type BtnState = 'idle' | 'loading' | 'success';

export function Button({
  label,
  onPress,
  state = 'idle',
  disabled,
}: {
  label: string;
  onPress: () => void;
  state?: BtnState;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const scale = useSharedValue(1);

  useEffect(() => {
    if (state === 'success') {
      // Sequenced: two assignments in a row cancel the first spring.
      scale.value = withSequence(
        withSpring(1.06, { damping: 10 }),
        withSpring(1, { damping: 14 })
      );
    }
  }, [state, scale]);

  const wrapStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const bgColor = state === 'success' ? colors.success : colors.accent;
  const fg = colors.textOnAccent;
  const shadowColor = state === 'success' ? colors.success : colors.accent;

  const handlePress = () => {
    if (disabled || state === 'loading') return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    scale.value = withSequence(
      withSpring(0.97, { damping: 15 }),
      withSpring(1, { damping: 12 })
    );
    onPress();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled || state === 'loading', busy: state === 'loading' }}
      onPress={handlePress}
      disabled={disabled || state === 'loading'}
    >
      <Animated.View
        style={[
          styles.btn,
          wrapStyle,
          { backgroundColor: bgColor },
          Platform.select({
            ios: {
              shadowColor,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.38,
              shadowRadius: 14,
            },
            android: { elevation: 6 },
          }),
        ]}
      >
        {state === 'loading' ? (
          <ActivityIndicator color={fg} />
        ) : (
          <View style={styles.row}>
            <Text style={[styles.label, { color: fg }]}>{label}</Text>
            <ChevronRight size={22} color={fg} strokeWidth={STROKE} />
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderRadius: layout.radius.md,
    paddingVertical: layout.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.sm,
  },
  label: {
    fontSize: 16,
    fontFamily: layout.font.displaySemiBold,
  },
});

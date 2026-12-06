import { useEffect } from 'react';
import {
  View,
  TextInput,
  TextInputProps,
  Pressable,
  StyleSheet,
  Platform,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { ClipboardPaste } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

const ICON = 22;
const STROKE = 1.8;

interface InputProps extends Omit<TextInputProps, 'style'> {
  onPastePress: () => void;
  error?: string;
}

export function Input({ onPastePress, error, onFocus, onBlur, ...rest }: InputProps) {
  const { colors } = useTheme();
  const focused = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1600 }),
        withTiming(0, { duration: 1600 })
      ),
      -1
    );
  }, [pulse]);

  const shellStyle = useAnimatedStyle(() => {
    const borderColor = interpolateColor(
      focused.value,
      [0, 1],
      [colors.border, colors.borderFocus]
    );
    const glowOpacity = focused.value * 0.35 + pulse.value * 0.08;
    return {
      borderColor,
      shadowColor: colors.accent,
      shadowOpacity: glowOpacity,
      shadowRadius: focused.value ? 12 : 6,
      shadowOffset: { width: 0, height: 0 },
      elevation: Platform.OS === 'android' ? (focused.value ? 6 : 2) : 0,
    };
  });

  const pasteScale = useSharedValue(1);
  const pasteStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pasteScale.value }],
  }));

  return (
    <View>
      <Animated.View
        style={[styles.shell, shellStyle, { backgroundColor: colors.surface }]}
      >
        <TextInput
          placeholderTextColor={colors.textSecondary}
          onFocus={(e) => {
            focused.value = withTiming(1, { duration: 300 });
            onFocus?.(e);
          }}
          onBlur={(e) => {
            focused.value = withTiming(0, { duration: 300 });
            onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              fontFamily: layout.font.body,
            },
          ]}
          {...rest}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Paste link from clipboard"
          onPressIn={() => {
            pasteScale.value = withTiming(0.92, { duration: 80 });
          }}
          onPressOut={() => {
            pasteScale.value = withTiming(1, { duration: 180 });
          }}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onPastePress();
          }}
          // 22 pt icon + 11 pt each side = 44 pt hit area.
          hitSlop={11}
        >
          <Animated.View style={pasteStyle}>
            <ClipboardPaste
              size={ICON}
              color={colors.textSecondary}
              strokeWidth={STROKE}
            />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: layout.radius.md,
    paddingHorizontal: layout.spacing.md,
    paddingVertical: Platform.OS === 'ios' ? 14 : 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    minHeight: 44,
  },
});

import { ViewProps, StyleSheet, Platform } from 'react-native';
import Animated from 'react-native-reanimated';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { useAnimatedSurfaceElevated } from '@src/theme/useAnimatedThemeColors';
import { cardShadowStyle } from '@src/theme/shadowStyles';

export function Card({ children, style, ...rest }: ViewProps) {
  const { colors, isDark } = useTheme();
  const animatedBg = useAnimatedSurfaceElevated();

  return (
    <Animated.View
      style={[
        styles.card,
        animatedBg,
        {
          borderColor: colors.border,
          ...Platform.select({
            ios: cardShadowStyle(isDark),
            android: cardShadowStyle(isDark),
          }),
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: layout.radius.lg,
    borderWidth: 1,
    overflow: Platform.OS === 'android' ? 'hidden' : 'visible',
  },
});

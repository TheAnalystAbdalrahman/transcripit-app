import { View, Text, StyleSheet } from 'react-native';
import { Captions } from 'lucide-react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

const ICON_SIZE = 48;
const STROKE = 1.8;

export function EmptyState({
  title,
  subtitle,
  delay = 0,
}: {
  title: string;
  subtitle: string;
  delay?: number;
}) {
  const { colors } = useTheme();

  return (
    <Animated.View
      entering={FadeInUp.delay(delay).springify()}
      style={styles.wrap}
    >
      <Captions
        size={ICON_SIZE}
        color={colors.textMuted}
        strokeWidth={STROKE}
      />
      <Text style={[styles.title, { color: colors.textSecondary }]}>
        {title}
      </Text>
      <Text style={[styles.sub, { color: colors.textMuted }]}>{subtitle}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: layout.spacing.xl,
    paddingHorizontal: layout.spacing.md,
  },
  title: {
    marginTop: layout.spacing.md,
    fontSize: 15,
    fontFamily: layout.font.bodyMedium,
    textAlign: 'center',
  },
  sub: {
    marginTop: layout.spacing.sm,
    fontSize: 14,
    fontFamily: layout.font.body,
    textAlign: 'center',
  },
});

import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import { AlertCircle } from 'lucide-react-native';
import { tokens } from '@src/theme/tokens';
import { layout } from '@src/theme';

/**
 * Last-resort screen for a render crash anywhere under the root layout.
 *
 * Expo Router renders this in place of the route that threw. It may replace the
 * layout's providers, so it reads colors straight from the tokens and uses the
 * system font (custom fonts may not have loaded). The error itself is logged,
 * never shown: a stack trace means nothing to a user.
 */
export function AppErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const colors = tokens[useColorScheme() === 'light' ? 'light' : 'dark'].colors;

  if (__DEV__) console.error(error);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AlertCircle size={44} color={colors.textSecondary} strokeWidth={1.8} />
      <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>
        Something went wrong
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]}>
        This screen ran into a problem. Try again, and if it keeps happening, restart the app.
      </Text>
      <Pressable
        onPress={() => void retry()}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.button,
          { backgroundColor: colors.accent, opacity: pressed ? 0.85 : 1 },
        ]}
      >
        <Text style={[styles.buttonText, { color: colors.textOnAccent }]}>Try again</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: layout.spacing.lg,
  },
  title: {
    marginTop: layout.spacing.md,
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
  body: {
    marginTop: layout.spacing.sm,
    marginBottom: layout.spacing.lg,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  button: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: layout.spacing.lg,
    borderRadius: layout.radius.md,
  },
  buttonText: { fontSize: 15, fontWeight: '600' },
});

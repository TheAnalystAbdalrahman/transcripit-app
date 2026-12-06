import { useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SearchX } from 'lucide-react-native';
import { Button } from '@src/components/ui/Button';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

export default function NotFoundScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
      ]}
    >
      <SearchX size={48} color={colors.textMuted} strokeWidth={1.8} />
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.textPrimary, fontFamily: layout.font.displaySemiBold }]}
      >
        Page not found
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary, fontFamily: layout.font.body }]}>
        That link doesn&apos;t lead anywhere in TranscripIt.
      </Text>
      <View style={styles.action}>
        <Button label="Go home" onPress={() => router.replace('/')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: layout.spacing.lg,
  },
  title: {
    marginTop: layout.spacing.md,
    fontSize: 22,
    textAlign: 'center',
  },
  body: {
    marginTop: layout.spacing.sm,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
  },
  action: {
    marginTop: layout.spacing.lg,
    alignSelf: 'stretch',
  },
});

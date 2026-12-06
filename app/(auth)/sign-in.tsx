import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { AuthForm } from '@src/components/ui/AuthForm';
import { useAuth } from '@src/context/AuthContext';

export default function SignInScreen() {
  const { signIn } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <AuthForm
      title="Welcome back"
      subtitle="Sign in for your own monthly translation allowance. Everything else works without an account."
      submitLabel="Sign in"
      fields={['email', 'password']}
      onSubmit={signIn}
      // The auth group is modal, so dismissing returns to wherever the user was
      // rather than resetting them to the home screen.
      onSuccess={() => router.back()}
      footer={
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.replace('/(auth)/forgot-password')}
            hitSlop={8}
          >
            <Text style={[styles.link, { color: colors.textSecondary }]}>Forgot your password?</Text>
          </Pressable>
          <View style={styles.row}>
            <Text style={[styles.muted, { color: colors.textMuted }]}>New here? </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.replace('/(auth)/sign-up')}
              hitSlop={8}
            >
              <Text style={[styles.link, { color: colors.accent }]}>Create an account</Text>
            </Pressable>
          </View>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  footer: { marginTop: layout.spacing.lg, gap: layout.spacing.md, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  link: { fontSize: 14, fontFamily: layout.font.bodySemiBold },
  muted: { fontSize: 14, fontFamily: layout.font.body },
});

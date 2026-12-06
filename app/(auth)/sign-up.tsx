import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { AuthForm } from '@src/components/ui/AuthForm';
import { useAuth } from '@src/context/AuthContext';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <AuthForm
      title="Create an account"
      subtitle="An account gives you your own monthly translation allowance. Your history stays on this device."
      submitLabel="Create account"
      fields={['email', 'password']}
      onSubmit={signUp}
      onSuccess={() => router.back()}
      // Projects with email confirmation on return no session, so the user is
      // not signed in yet and telling them "you're in" would be a lie. This
      // covers both cases without needing to know which is configured.
      successMessage="Account created. If we sent you a confirmation email, open it to finish signing in."
      footer={
        <View style={styles.footer}>
          <View style={styles.row}>
            <Text style={[styles.muted, { color: colors.textMuted }]}>Already have one? </Text>
            <Pressable
              accessibilityRole="link"
              onPress={() => router.replace('/(auth)/sign-in')}
              hitSlop={8}
            >
              <Text style={[styles.link, { color: colors.accent }]}>Sign in</Text>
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

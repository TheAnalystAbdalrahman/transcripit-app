import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import type { AuthResult } from '@src/context/AuthContext';

export type AuthField = 'email' | 'password';

interface Props {
  title: string;
  subtitle: string;
  submitLabel: string;
  fields: AuthField[];
  onSubmit: (email: string, password: string) => Promise<AuthResult>;
  onSuccess: (email: string) => void;
  /** Rendered under the button — a link to the other screen. */
  footer?: React.ReactNode;
  /** Shown instead of the form once submission succeeds, e.g. "check your inbox". */
  successMessage?: string;
}

/**
 * Shared shell for sign in, sign up and password reset.
 *
 * Validation is deliberately minimal and client-side only: enough to catch an
 * empty field or an obvious typo before a round-trip, never enough to disagree
 * with the server about what is acceptable. The server is the authority, so its
 * message is what gets shown when the two differ.
 */
export function AuthForm({
  title,
  subtitle,
  submitLabel,
  fields,
  onSubmit,
  onSuccess,
  footer,
  successMessage,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const needsPassword = fields.includes('password');

  const validate = (): string | null => {
    if (!email.trim()) return 'Enter your email address.';
    // Loose on purpose: rejecting valid-but-unusual addresses is worse than
    // letting the server decide.
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'That does not look like an email address.';
    if (needsPassword && password.length < 6) {
      return 'Passwords need at least 6 characters.';
    }
    return null;
  };

  const submit = async () => {
    const invalid = validate();
    if (invalid) {
      setError(invalid);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    setBusy(true);
    setError(null);
    const result = await onSubmit(email, password);
    setBusy(false);

    if (result.ok) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (successMessage) setDone(true);
      else onSuccess(email.trim());
      return;
    }
    setError(result.message);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + layout.spacing.md, paddingBottom: insets.bottom + 32 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.back}
          hitSlop={12}
        >
          <ArrowLeft size={22} color={colors.textSecondary} strokeWidth={1.8} />
        </Pressable>

        <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>

        {done && successMessage ? (
          <View style={[styles.notice, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={[styles.noticeText, { color: colors.textPrimary }]}>{successMessage}</Text>
          </View>
        ) : (
          <>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={(v) => {
                setEmail(v);
                setError(null);
              }}
              placeholder="you@example.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              inputMode="email"
              editable={!busy}
              style={[
                styles.input,
                { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface },
              ]}
            />

            {needsPassword ? (
              <>
                <Text style={[styles.label, { color: colors.textSecondary }]}>Password</Text>
                <TextInput
                  value={password}
                  onChangeText={(v) => {
                    setPassword(v);
                    setError(null);
                  }}
                  placeholder="At least 6 characters"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="password"
                  editable={!busy}
                  onSubmitEditing={submit}
                  returnKeyType="go"
                  style={[
                    styles.input,
                    { color: colors.textPrimary, borderColor: colors.border, backgroundColor: colors.surface },
                  ]}
                />
              </>
            ) : null}

            {error ? (
              <Text style={[styles.error, { color: colors.error }]} accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}

            <Pressable
              onPress={submit}
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy, busy }}
              style={[styles.button, { backgroundColor: colors.accent, opacity: busy ? 0.7 : 1 }]}
            >
              {busy ? (
                <ActivityIndicator size="small" color={colors.textOnAccent} />
              ) : (
                <Text style={[styles.buttonText, { color: colors.textOnAccent }]}>{submitLabel}</Text>
              )}
            </Pressable>

            {footer}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: layout.spacing.lg, gap: layout.spacing.sm },
  back: { alignSelf: 'flex-start', paddingVertical: layout.spacing.sm },
  title: { fontSize: 26, fontFamily: layout.font.displayBold, marginTop: layout.spacing.sm },
  subtitle: { fontSize: 14, fontFamily: layout.font.body, marginBottom: layout.spacing.md },
  label: { fontSize: 12, fontFamily: layout.font.bodySemiBold, marginTop: layout.spacing.sm },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: layout.radius.md,
    paddingHorizontal: layout.spacing.md,
    paddingVertical: layout.spacing.md - 2,
    fontSize: 15,
    fontFamily: layout.font.body,
  },
  error: { fontSize: 13, fontFamily: layout.font.body, marginTop: layout.spacing.xs },
  button: {
    marginTop: layout.spacing.lg,
    borderRadius: layout.radius.md,
    paddingVertical: layout.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  buttonText: { fontSize: 15, fontFamily: layout.font.bodySemiBold },
  notice: {
    borderRadius: layout.radius.md,
    padding: layout.spacing.md,
    marginTop: layout.spacing.md,
  },
  noticeText: { fontSize: 14, fontFamily: layout.font.body, lineHeight: 20 },
});

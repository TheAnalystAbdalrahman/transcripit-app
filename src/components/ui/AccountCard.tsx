import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LogIn, LogOut, Trash2, UserRound } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { Card } from '@src/components/ui/Card';
import { useAuth } from '@src/context/AuthContext';
import { deleteAccount } from '@src/services/account';

const ICON = 20;
const STROKE = 1.8;

/**
 * Account state and the entry point to the auth screens.
 *
 * Signed out is a normal, supported state rather than a problem to nag about:
 * the caption reader works fully without an account, so this explains what
 * signing in adds instead of demanding it. Renders nothing when the build has
 * no Supabase configuration, so a misconfigured build does not offer a door
 * that leads nowhere.
 */
export function AccountCard() {
  const { colors } = useTheme();
  const router = useRouter();
  const { isConfigured, isReady, isSignedIn, user, signOut } = useAuth();

  const [deleting, setDeleting] = useState(false);

  if (!isConfigured) return null;

  const runDelete = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      await signOut();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      Alert.alert('Account deleted', 'Your account and its data have been deleted.');
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert(
        'Account not deleted',
        err instanceof Error ? err.message : 'Please try again later.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const confirmDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert(
      'Delete account?',
      'This permanently deletes your account and its usage records. History saved on this device is not affected. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete account', style: 'destructive', onPress: () => void runDelete() },
      ]
    );
  };

  const confirmSignOut = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert('Sign out', 'Everything keeps working without an account. Translations go back to the shared limit.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          void signOut();
          Haptics.selectionAsync();
        },
      },
    ]);
  };

  if (!isReady) {
    return (
      <Card style={styles.card}>
        <Text style={[styles.muted, { color: colors.textMuted }]}>Checking your account…</Text>
      </Card>
    );
  }

  if (!isSignedIn) {
    return (
      <Card style={styles.card}>
        <Pressable
          style={styles.row}
          onPress={() => router.push('/(auth)/sign-in')}
          accessibilityRole="button"
        >
          <LogIn size={ICON} color={colors.accent} strokeWidth={STROKE} />
          <View style={styles.grow}>
            <Text style={[styles.label, { color: colors.textPrimary }]}>Sign in</Text>
            <Text style={[styles.muted, { color: colors.textMuted }]}>
              Get your own monthly translation allowance
            </Text>
          </View>
        </Pressable>
      </Card>
    );
  }

  return (
    <Card style={styles.card}>
      <View
        style={[
          styles.row,
          { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
        ]}
      >
        <UserRound size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
        <View style={styles.grow}>
          <Text style={[styles.label, { color: colors.textPrimary }]} numberOfLines={1}>
            {user?.email ?? 'Signed in'}
          </Text>
          <Text style={[styles.muted, { color: colors.textMuted }]}>Free plan</Text>
        </View>
      </View>
      <Pressable
        style={[
          styles.row,
          { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
        ]}
        onPress={confirmSignOut}
        accessibilityRole="button"
      >
        <LogOut size={ICON} color={colors.accent} strokeWidth={STROKE} />
        <Text style={[styles.label, { color: colors.accent }]}>Sign out</Text>
      </Pressable>
      <Pressable
        style={styles.row}
        onPress={confirmDelete}
        disabled={deleting}
        accessibilityRole="button"
        accessibilityLabel="Delete account"
        accessibilityState={{ disabled: deleting, busy: deleting }}
      >
        {deleting ? (
          <ActivityIndicator size="small" color={colors.error} />
        ) : (
          <Trash2 size={ICON} color={colors.error} strokeWidth={STROKE} />
        )}
        <Text style={[styles.label, { color: colors.error }]}>Delete account</Text>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: layout.spacing.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.md,
    paddingVertical: layout.spacing.md,
    paddingHorizontal: layout.spacing.md,
    minHeight: 56,
  },
  grow: { flex: 1, gap: 2 },
  label: { fontSize: 15, fontFamily: layout.font.bodyMedium },
  muted: { fontSize: 12, fontFamily: layout.font.body },
});

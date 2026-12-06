import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Plug, RotateCcw, Check, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { Card } from '@src/components/ui/Card';
import {
  checkReachability,
  getApiBaseOverride,
  getApiBaseUrl,
  getBundledApiBaseUrl,
  normalizeBaseUrl,
  setApiBaseOverride,
} from '@src/services/apiBase';

const ICON = 18;
const STROKE = 1.8;

type Probe = { state: 'idle' | 'testing' } | { state: 'done'; ok: boolean; detail: string };

/**
 * Lets the API address be changed at runtime.
 *
 * EXPO_PUBLIC_API_URL is inlined at build time, so without this every change of
 * host needs a fresh EAS build — which makes testing one binary against an
 * emulator, a physical device, and a tunnel impractical.
 *
 * This is a diagnostic surface. Gate it behind a debug flag before any public
 * release, since pointing the app at an arbitrary host is not something end
 * users should be able to do.
 */
export function ApiServerCard() {
  const { colors } = useTheme();
  const [draft, setDraft] = useState(getApiBaseOverride() ?? '');
  const [active, setActive] = useState(getApiBaseUrl());
  const [probe, setProbe] = useState<Probe>({ state: 'idle' });

  const runTest = useCallback(async () => {
    setProbe({ state: 'testing' });
    const result = await checkReachability();
    const ok = result.kind === 'ok';
    Haptics.notificationAsync(
      ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error
    );
    const detail =
      result.kind === 'ok'
        ? `Reachable in ${result.latencyMs}ms`
        : result.kind === 'bad-status'
          ? `Reached the server, but it answered ${result.status}. Check the /api/v1 path.`
          : result.reason;
    setProbe({ state: 'done', ok, detail });
  }, []);

  const apply = useCallback(async () => {
    const normalized = normalizeBaseUrl(draft);
    if (draft.trim() && !normalized) {
      setProbe({ state: 'done', ok: false, detail: 'Not a valid http(s) URL.' });
      return;
    }
    await setApiBaseOverride(normalized);
    setActive(getApiBaseUrl());
    setProbe({ state: 'idle' });
    Haptics.selectionAsync();
    await runTest();
  }, [draft, runTest]);

  const reset = useCallback(async () => {
    await setApiBaseOverride(null);
    setDraft('');
    setActive(getApiBaseUrl());
    setProbe({ state: 'idle' });
    Haptics.selectionAsync();
  }, []);

  const isOverridden = getApiBaseOverride() !== null;

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <Plug size={ICON} color={colors.accent} strokeWidth={STROKE} />
        <Text style={[styles.label, { color: colors.textPrimary }]}>API server</Text>
      </View>

      <Text style={[styles.mono, { color: colors.textSecondary }]} numberOfLines={2}>
        {active}
      </Text>
      <Text style={[styles.hint, { color: colors.textMuted }]}>
        {isOverridden ? `Overridden. Built-in: ${getBundledApiBaseUrl()}` : 'Using the built-in address.'}
      </Text>

      <TextInput
        value={draft}
        onChangeText={setDraft}
        placeholder="http://192.168.1.10:3000/api/v1"
        placeholderTextColor={colors.textMuted}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        style={[
          styles.input,
          {
            color: colors.textPrimary,
            borderColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      />

      <View style={styles.actions}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={apply}
          style={[styles.button, { backgroundColor: colors.accent }]}
        >
          <Text style={[styles.buttonText, { color: colors.textOnAccent }]}>Save &amp; test</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={runTest}
          style={[styles.button, styles.buttonGhost, { borderColor: colors.border }]}
        >
          <Text style={[styles.buttonText, { color: colors.textPrimary }]}>Test</Text>
        </TouchableOpacity>
        {isOverridden ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Reset to the bundled API address"
            onPress={reset}
            style={styles.iconButton}
          >
            <RotateCcw size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
          </TouchableOpacity>
        ) : null}
      </View>

      {probe.state === 'testing' ? (
        <View style={styles.resultRow}>
          <ActivityIndicator size="small" color={colors.accent} />
          <Text style={[styles.hint, { color: colors.textSecondary }]}>Testing…</Text>
        </View>
      ) : null}

      {probe.state === 'done' ? (
        <View style={styles.resultRow}>
          {probe.ok ? (
            <Check size={ICON} color={colors.success} strokeWidth={STROKE} />
          ) : (
            <X size={ICON} color={colors.error} strokeWidth={STROKE} />
          )}
          <Text
            style={[styles.hint, { color: probe.ok ? colors.success : colors.error, flexShrink: 1 }]}
          >
            {probe.detail}
          </Text>
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: layout.spacing.lg,
    padding: layout.spacing.md,
    gap: layout.spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.sm,
  },
  label: {
    fontSize: 15,
    fontFamily: layout.font.bodySemiBold,
  },
  mono: {
    fontSize: 12,
    fontFamily: layout.font.mono,
  },
  hint: {
    fontSize: 12,
    fontFamily: layout.font.body,
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: layout.radius.sm,
    paddingHorizontal: layout.spacing.sm,
    paddingVertical: layout.spacing.sm,
    fontSize: 13,
    fontFamily: layout.font.mono,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.sm,
  },
  button: {
    paddingVertical: layout.spacing.sm,
    paddingHorizontal: layout.spacing.md,
    borderRadius: layout.radius.sm,
  },
  buttonGhost: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  buttonText: {
    fontSize: 13,
    fontFamily: layout.font.bodySemiBold,
  },
  iconButton: {
    padding: layout.spacing.sm,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.sm,
  },
});

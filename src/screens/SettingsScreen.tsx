import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  FadeInRight,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  Moon,
  Sun,
  Globe,
  Trash2,
  ChevronRight,
  Check,
  Smartphone as SmartphoneIcon,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { layout } from '@/theme';
import { useTheme } from '@/theme/ThemeContext';
import type { ThemePreference } from '@/theme/tokens';
import { useAnimatedScreenBackground } from '@/theme/useAnimatedThemeColors';
import { Card } from '@/components/ui/Card';
import { ApiServerCard } from '@/components/ui/ApiServerCard';
import { AccountCard } from '@/components/ui/AccountCard';
import { useAuth } from '@/context/AuthContext';
import { devToolsEnabled } from '@/config/devTools';
import { TRANSLATION_LANGUAGES } from '@/constants/config';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useHistoryStore } from '@/stores/useHistoryStore';

const ICON = 22;
const STROKE = 1.8;
/** From app.json via expo-constants, so it cannot drift from the build. */
const APP_VERSION = Constants.expoConfig?.version ? `v${Constants.expoConfig.version}` : '';

// A globally-chosen caption language can only ever be a preference: captions
// exist per video. fetchYouTubeTranscript falls back to the video's own default
// track when the preferred one is absent, so picking a rare language no longer
// makes most videos fail to load.
const languages = TRANSLATION_LANGUAGES;

function AppearanceAnimatedIcon() {
  const { colors, isDark } = useTheme();
  const rotation = useSharedValue(isDark ? 0 : 180);

  useEffect(() => {
    rotation.value = withSpring(isDark ? 0 : 180, { damping: 12 });
  }, [isDark, rotation]);

  const rotateStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View style={rotateStyle}>
      {isDark ? (
        <Moon size={20} color={colors.accent} strokeWidth={STROKE} />
      ) : (
        <Sun size={20} color={colors.accent} strokeWidth={STROKE} />
      )}
    </Animated.View>
  );
}

function ThemeToggle() {
  // Driven by `preference`, not the resolved `mode`: with System selected the
  // resolved mode is light or dark, which would highlight the wrong segment.
  const { colors, preference, setPreference } = useTheme();
  const options: {
    label: string;
    value: ThemePreference;
    icon: typeof Sun;
  }[] = [
    { label: 'Light', value: 'light', icon: Sun },
    { label: 'Dark', value: 'dark', icon: Moon },
    { label: 'System', value: 'system', icon: SmartphoneIcon },
  ];

  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surfaceElevated,
        borderRadius: 12,
        padding: 4,
        marginTop: 8,
      }}
    >
      {options.map(({ label, value, icon: Icon }) => {
        const isActive = preference === value;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={`${label} theme`}
            accessibilityState={{ checked: isActive, selected: isActive }}
            onPress={() => {
              if (!isActive) {
                Haptics.selectionAsync();
                setPreference(value);
              }
            }}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              paddingVertical: 10,
              borderRadius: 9,
              backgroundColor: isActive ? colors.accent : 'transparent',
            }}
          >
            <Icon
              size={15}
              color={isActive ? colors.textOnAccent : colors.textSecondary}
              strokeWidth={2}
            />
            <Text
              style={{
                fontSize: 13,
                fontFamily: layout.font.bodySemiBold,
                color: isActive ? colors.textOnAccent : colors.textSecondary,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { isConfigured: accountsEnabled } = useAuth();
  const animatedBg = useAnimatedScreenBackground();
  const defaultLanguage = useSettingsStore((s) => s.defaultLanguage);
  const setDefaultLanguage = useSettingsStore((s) => s.setDefaultLanguage);
  const clearHistory = useHistoryStore((s) => s.clearHistory);

  const [showLang, setShowLang] = useState(false);

  const handleClear = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Alert.alert('Clear history', 'Remove all recent videos?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: () => {
          clearHistory();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const selectedLangName =
    languages.find((l) => l.code === defaultLanguage)?.name ?? 'English';

  return (
    <Animated.View
      style={[
        styles.root,
        animatedBg,
        { paddingTop: insets.top + 8, paddingHorizontal: layout.spacing.md },
      ]}
    >
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: colors.textPrimary }]}>
          Settings
        </Text>

        {/* AccountCard renders nothing without Supabase config, so drop its heading too. */}
        {accountsEnabled ? (
          <>
            <Text style={[styles.sectionFirst, { color: colors.textMuted }]}>Account</Text>
            <AccountCard />
          </>
        ) : null}

        <View style={styles.sectionHeaderRow}>
          <Text
            style={[accountsEnabled ? styles.section : styles.sectionFirst, { color: colors.textMuted }]}
          >
            Appearance
          </Text>
          <AppearanceAnimatedIcon />
        </View>
        <Card style={styles.card}>
          <View style={styles.themeBlock}>
            <Text style={[styles.themeLabel, { color: colors.textPrimary }]}>
              Theme
            </Text>
            <ThemeToggle />
          </View>
        </Card>

        <Text style={[styles.section, { color: colors.textMuted }]}>Captions</Text>
        <Card style={styles.card}>
          <Animated.View entering={FadeInRight.delay(80)}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Preferred captions, ${selectedLangName}`}
              accessibilityHint="Opens the list of caption languages"
              style={styles.row}
              onPress={() => setShowLang(true)}
              activeOpacity={0.85}
            >
              <Globe size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
              <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
                Preferred captions
              </Text>
              <Text style={[styles.rowValue, { color: colors.textSecondary }]}>
                {selectedLangName}
              </Text>
              <ChevronRight size={ICON} color={colors.textMuted} strokeWidth={STROKE} />
            </TouchableOpacity>
          </Animated.View>
        </Card>

        <Text style={[styles.section, { color: colors.textMuted }]}>Data</Text>
        <Card style={styles.card}>
          <TouchableOpacity accessibilityRole="button" style={styles.row} onPress={handleClear}>
            <Trash2 size={ICON} color={colors.error} strokeWidth={STROKE} />
            <Text style={[styles.destructive, { color: colors.error }]}>
              Clear History
            </Text>
          </TouchableOpacity>
        </Card>

        {devToolsEnabled ? (
          <>
            <Text style={[styles.section, { color: colors.textMuted }]}>Developer</Text>
            <ApiServerCard />
          </>
        ) : null}

        <Text style={[styles.section, { color: colors.textMuted }]}>About</Text>
        <Card style={styles.card}>
          {/* A "Rate this app" row belongs here once there is a store listing,
              using the native review prompt rather than a web link. */}
          <View style={styles.row}>
            <Text style={[styles.rowLabel, { color: colors.textPrimary }]}>
              TranscripIt
            </Text>
            <Text style={[styles.rowValue, { color: colors.textSecondary }]}>
              {APP_VERSION}
            </Text>
          </View>
        </Card>
      </ScrollView>

      <Modal
        visible={showLang}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowLang(false)}
      >
        <View style={styles.modalBg}>
          {/* A sibling of the dialog, not its parent, so it never hides the
              options from screen readers. Android back also closes. */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close"
            onPress={() => setShowLang(false)}
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
          />
          <View
            accessibilityViewIsModal
            style={[styles.modalBox, { backgroundColor: colors.surfaceElevated }]}
          >
            <Text
              accessibilityRole="header"
              style={[styles.modalTitle, { color: colors.textPrimary }]}
            >
              Preferred captions
            </Text>
            <ScrollView style={styles.langList}>
              {languages.map((lang) => {
                const selected = lang.code === defaultLanguage;
                return (
                  <TouchableOpacity
                    accessibilityRole="radio"
                    accessibilityLabel={lang.name}
                    accessibilityState={{ checked: selected }}
                    key={lang.code}
                    style={styles.langRow}
                    onPress={async () => {
                      await setDefaultLanguage(lang.code);
                      setShowLang(false);
                      Haptics.selectionAsync();
                    }}
                  >
                    <Text
                      style={[
                        styles.langText,
                        {
                          color: selected ? colors.accent : colors.textPrimary,
                          fontFamily: selected ? layout.font.bodySemiBold : layout.font.body,
                        },
                      ]}
                    >
                      {lang.name}
                    </Text>
                    {selected ? (
                      <Check size={ICON} color={colors.accent} strokeWidth={STROKE} />
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  screenTitle: {
    fontSize: 28,
    fontFamily: layout.font.displaySemiBold,
    marginBottom: layout.spacing.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: layout.spacing.sm,
  },
  sectionFirst: {
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontFamily: layout.font.bodyMedium,
    marginBottom: layout.spacing.sm,
    marginTop: 0,
  },
  section: {
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontFamily: layout.font.bodyMedium,
    marginBottom: layout.spacing.sm,
    marginTop: layout.spacing.md,
  },
  card: { marginBottom: layout.spacing.sm },
  themeBlock: {
    paddingVertical: layout.spacing.md,
    paddingHorizontal: layout.spacing.md,
  },
  themeLabel: {
    fontSize: 15,
    fontFamily: layout.font.bodyMedium,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: layout.spacing.md,
    paddingHorizontal: layout.spacing.md,
    gap: layout.spacing.sm,
  },
  rowLabel: { flex: 1, fontSize: 15, fontFamily: layout.font.body },
  rowValue: { fontSize: 14, fontFamily: layout.font.body },
  destructive: { flex: 1, fontSize: 15, fontFamily: layout.font.bodyMedium },
  modalBg: {
    flex: 1,
    justifyContent: 'center',
    padding: layout.spacing.lg,
  },
  modalBox: {
    maxHeight: '80%',
    borderRadius: layout.radius.lg,
    padding: layout.spacing.md,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: layout.font.displaySemiBold,
    marginBottom: layout.spacing.sm,
  },
  langList: { flexGrow: 0 },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    paddingVertical: layout.spacing.sm,
  },
  langText: { fontSize: 16, fontFamily: layout.font.body },
});

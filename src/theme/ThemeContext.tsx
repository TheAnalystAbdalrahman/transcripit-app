import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  tokens,
  type ThemeMode,
  type ThemePreference,
  type ThemeColors,
} from './tokens';

const STORAGE_KEY = '@transcripit_theme';

/**
 * Follow the OS by default, which is what app.json's
 * `userInterfaceStyle: "automatic"` has always advertised. Previously the code
 * hardcoded dark and never read the OS scheme, so the config was misleading.
 */
const DEFAULT_PREFERENCE: ThemePreference = 'system';

/** Used when the OS reports no preference (`useColorScheme()` returns null). */
const SYSTEM_FALLBACK: ThemeMode = 'dark';

interface ThemeContextType {
  /** Resolved theme in use. 'system' is already collapsed to light or dark. */
  mode: ThemeMode;
  /** What the user selected, including 'system'. */
  preference: ThemePreference;
  colors: ThemeColors;
  setPreference: (preference: ThemePreference) => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

function isPreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(DEFAULT_PREFERENCE);
  const systemScheme = useColorScheme();

  const mode: ThemeMode =
    preference === 'system' ? (systemScheme ?? SYSTEM_FALLBACK) : preference;

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((saved) => {
        // Values persisted before 'system' existed were 'light' or 'dark', so
        // they still parse and are honoured as explicit choices.
        if (isPreference(saved)) setPreferenceState(saved);
      })
      .catch(() => {});
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, []);

  const value = useMemo((): ThemeContextType => {
    const pack = tokens[mode];
    return {
      mode,
      preference,
      colors: pack.colors as ThemeColors,
      setPreference,
      isDark: mode === 'dark',
    };
  }, [mode, preference, setPreference]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
}

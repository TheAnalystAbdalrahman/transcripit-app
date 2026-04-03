import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Animated, {
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { tokens, type ThemeMode, type ThemeColors, type ThemeShadowStrings } from './tokens';

const STORAGE_KEY = '@transcripit_theme';

interface ThemeContextType {
  mode: ThemeMode;
  colors: ThemeColors;
  shadows: ThemeShadowStrings;
  themeTransition: SharedValue<number>;
  setMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  isDark: boolean;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('dark');
  const themeTransition = useSharedValue(0);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((saved) => {
      if (saved === 'light' || saved === 'dark') {
        setModeState(saved);
        themeTransition.value = saved === 'light' ? 1 : 0;
      }
    });
  }, [themeTransition]);

  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next);
      themeTransition.value = withTiming(next === 'light' ? 1 : 0, {
        duration: 350,
      });
      AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
    },
    [themeTransition]
  );

  const toggleTheme = useCallback(() => {
    const next: ThemeMode = mode === 'dark' ? 'light' : 'dark';
    setMode(next);
  }, [mode, setMode]);

  const value = useMemo((): ThemeContextType => {
    const pack = tokens[mode];
    return {
      mode,
      colors: pack.colors as ThemeColors,
      shadows: pack.shadows,
      themeTransition,
      setMode,
      toggleTheme,
      isDark: mode === 'dark',
    };
  }, [mode, setMode, toggleTheme, themeTransition]);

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

export const useAppTheme = useTheme;

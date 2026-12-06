import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, SpaceGrotesk_700Bold, SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { ThemeProvider } from '@src/theme/ThemeContext';
import { ThemedStatusBar } from '@src/theme/ThemedStatusBar';
import { loadApiBaseOverride } from '@src/services/apiBase';
import { AuthProvider } from '@src/context/AuthContext';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';

SplashScreen.preventAutoHideAsync();

// Expo Router renders this instead of a route that throws while rendering.
export { AppErrorBoundary as ErrorBoundary } from '@src/components/ui/AppErrorBoundary';

export default function RootLayout() {
  useFrameworkReady();

  const [fontsLoaded] = useFonts({
    SpaceGrotesk_700Bold,
    SpaceGrotesk_600SemiBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    JetBrainsMono_400Regular,
  });

  const loadSettings = useSettingsStore((state) => state.loadSettings);
  const loadHistory = useHistoryStore((state) => state.loadHistory);
  const [apiBaseLoaded, setApiBaseLoaded] = useState(false);

  // Both are stable Zustand selectors, so this still runs only on mount.
  useEffect(() => {
    loadSettings();
    loadHistory();
  }, [loadSettings, loadHistory]);

  // Must finish before the first render, or a request could fire against the
  // bundled URL while a saved override is still loading.
  useEffect(() => {
    void loadApiBaseOverride().finally(() => setApiBaseLoaded(true));
  }, []);

  const ready = fontsLoaded && apiBaseLoaded;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AuthProvider>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="transcript"
              options={{ title: 'TranscripIt', headerShown: false }}
            />
            <Stack.Screen name="(auth)" options={{ presentation: 'modal' }} />
            <Stack.Screen name="+not-found" />
          </Stack>
          <ThemedStatusBar />
        </AuthProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

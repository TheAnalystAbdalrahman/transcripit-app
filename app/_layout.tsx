import { useEffect } from 'react';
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
import { AudioProvider } from '@src/context/AudioContext';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import '../global.css';

SplashScreen.preventAutoHideAsync();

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

  // Both are stable Zustand selectors, so this still runs only on mount.
  useEffect(() => {
    loadSettings();
    loadHistory();
  }, [loadSettings, loadHistory]);

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <AudioProvider>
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
            <Stack.Screen name="+not-found" />
          </Stack>
          <ThemedStatusBar />
        </AudioProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

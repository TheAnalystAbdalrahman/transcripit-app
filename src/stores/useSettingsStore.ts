import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface SettingsStore {
  defaultLanguage: string;
  isLoaded: boolean;
  setDefaultLanguage: (language: string) => Promise<void>;
  loadSettings: () => Promise<void>;
}

const SETTINGS_STORAGE_KEY = '@transcripit_settings';

export const useSettingsStore = create<SettingsStore>((set) => ({
  defaultLanguage: 'en',
  isLoaded: false,

  loadSettings: async () => {
    try {
      const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      if (stored) {
        const settings = JSON.parse(stored) as Record<string, unknown>;
        const { defaultLanguage: lang } = settings;
        set({
          defaultLanguage:
            typeof lang === 'string' ? lang : 'en',
          isLoaded: true,
        });
      } else {
        set({ isLoaded: true });
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
      set({ isLoaded: true });
    }
  },

  setDefaultLanguage: async (defaultLanguage) => {
    set({ defaultLanguage });

    try {
      const stored = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      const settings = stored ? JSON.parse(stored) : {};
      await AsyncStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...settings, defaultLanguage })
      );
    } catch (error) {
      console.error('Failed to save default language:', error);
    }
  },
}));

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { HistoryItem } from '@/types';
import { config } from '@/constants/config';

interface HistoryStore {
  history: HistoryItem[];
  isLoaded: boolean;
  addToHistory: (item: Omit<HistoryItem, 'timestamp'>) => Promise<void>;
  removeFromHistory: (videoId: string) => Promise<void>;
  clearHistory: () => Promise<void>;
  loadHistory: () => Promise<void>;
}

const HISTORY_STORAGE_KEY = '@transcripit_history';

export const useHistoryStore = create<HistoryStore>((set, get) => ({
  history: [],
  isLoaded: false,

  loadHistory: async () => {
    try {
      const stored = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
      if (stored) {
        const history = JSON.parse(stored);
        set({ history, isLoaded: true });
      } else {
        set({ isLoaded: true });
      }
    } catch (error) {
      console.error('Failed to load history:', error);
      set({ isLoaded: true });
    }
  },

  addToHistory: async (item) => {
    const { history } = get();
    const newItem: HistoryItem = {
      ...item,
      timestamp: Date.now(),
    };

    const filtered = history.filter((h) => h.videoId !== item.videoId);
    const newHistory = [newItem, ...filtered].slice(0, config.maxHistoryItems);

    set({ history: newHistory });

    try {
      await AsyncStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(newHistory)
      );
    } catch (error) {
      console.error('Failed to save history:', error);
    }
  },

  removeFromHistory: async (videoId) => {
    const { history } = get();
    const newHistory = history.filter((h) => h.videoId !== videoId);

    set({ history: newHistory });

    try {
      await AsyncStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(newHistory)
      );
    } catch (error) {
      console.error('Failed to remove from history:', error);
    }
  },

  clearHistory: async () => {
    set({ history: [] });

    try {
      await AsyncStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear history:', error);
    }
  },
}));

import { useHistoryStore } from '@/stores/useHistoryStore';
import type { HistoryItem } from '@/types';

export function useHistory() {
  const history = useHistoryStore((s) => s.history);
  const isLoaded = useHistoryStore((s) => s.isLoaded);
  const loadHistory = useHistoryStore((s) => s.loadHistory);
  const addToHistory = useHistoryStore((s) => s.addToHistory);
  const removeFromHistory = useHistoryStore((s) => s.removeFromHistory);
  const clearHistory = useHistoryStore((s) => s.clearHistory);

  return {
    history,
    isLoaded,
    loadHistory,
    addToHistory,
    removeFromHistory,
    clearHistory,
  };
}

export type { HistoryItem };

import { useHistoryStore } from '@/stores/useHistoryStore';
import type { HistoryItem } from '@/types';

export function useHistory() {
  const history = useHistoryStore((s) => s.history);
  const isLoaded = useHistoryStore((s) => s.isLoaded);
  const removeFromHistory = useHistoryStore((s) => s.removeFromHistory);

  return { history, isLoaded, removeFromHistory };
}

export type { HistoryItem };

import { useCallback } from 'react';
import * as Clipboard from 'expo-clipboard';

export function useClipboard() {
  const paste = useCallback(async () => {
    const text = await Clipboard.getStringAsync();
    return text ?? '';
  }, []);

  return { paste };
}

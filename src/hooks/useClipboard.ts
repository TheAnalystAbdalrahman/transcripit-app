import { useCallback } from 'react';
import * as Clipboard from 'expo-clipboard';

export function useClipboard() {
  const paste = useCallback(async () => {
    const text = await Clipboard.getStringAsync();
    return text ?? '';
  }, []);

  const copy = useCallback(async (text: string) => {
    await Clipboard.setStringAsync(text);
  }, []);

  return { paste, copy };
}

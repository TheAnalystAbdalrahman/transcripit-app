import { useEffect } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Reads `message` aloud with VoiceOver / TalkBack whenever it changes to a
 * non-empty value. Use it for errors and confirmations that appear without
 * moving focus, which a screen-reader user would otherwise never hear.
 */
export function useAnnounce(message: string | null | undefined) {
  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}

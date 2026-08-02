import { useAudio } from '@src/context/AudioContext';

/** @deprecated Prefer useAudio from AudioContext */
export function useAudioPlayer() {
  return useAudio();
}

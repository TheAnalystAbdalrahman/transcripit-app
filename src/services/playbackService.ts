import TrackPlayer, { Event } from 'react-native-track-player';

const SKIP_SEC = 15;

/**
 * Seek by a relative offset, clamped to the track. getProgress() replaces the
 * deprecated getPosition()/getDuration() pair and reads both in one call.
 */
async function skipBy(offsetSeconds: number): Promise<void> {
  const { position, duration } = await TrackPlayer.getProgress();
  const target = position + offsetSeconds;
  const clamped = duration > 0 ? Math.min(target, duration) : target;
  await TrackPlayer.seekTo(Math.max(0, clamped));
}

/**
 * Headless playback service for lock screen / notification / BT controls (required on Android).
 */
export async function playbackService(): Promise<void> {
  TrackPlayer.addEventListener(Event.RemotePlay, () => {
    void TrackPlayer.play();
  });
  TrackPlayer.addEventListener(Event.RemotePause, () => {
    void TrackPlayer.pause();
  });
  TrackPlayer.addEventListener(Event.RemoteStop, () => {
    void TrackPlayer.reset();
  });
  TrackPlayer.addEventListener(Event.RemoteSeek, (e) => {
    void TrackPlayer.seekTo(e.position);
  });
  TrackPlayer.addEventListener(Event.RemoteNext, async () => {
    await skipBy(SKIP_SEC);
  });
  TrackPlayer.addEventListener(Event.RemotePrevious, async () => {
    await skipBy(-SKIP_SEC);
  });
  TrackPlayer.addEventListener(Event.RemoteJumpBackward, async (e) => {
    await skipBy(-e.interval);
  });
  TrackPlayer.addEventListener(Event.RemoteJumpForward, async (e) => {
    await skipBy(e.interval);
  });
}

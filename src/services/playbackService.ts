import TrackPlayer, { Event } from 'react-native-track-player';

const SKIP_SEC = 15;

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
    const pos = await TrackPlayer.getPosition();
    const dur = await TrackPlayer.getDuration();
    const next = pos + SKIP_SEC;
    await TrackPlayer.seekTo(dur > 0 ? Math.min(next, dur) : next);
  });
  TrackPlayer.addEventListener(Event.RemotePrevious, async () => {
    const pos = await TrackPlayer.getPosition();
    await TrackPlayer.seekTo(Math.max(0, pos - SKIP_SEC));
  });
  TrackPlayer.addEventListener(Event.RemoteJumpBackward, async (e) => {
    const pos = await TrackPlayer.getPosition();
    await TrackPlayer.seekTo(Math.max(0, pos - e.interval));
  });
  TrackPlayer.addEventListener(Event.RemoteJumpForward, async (e) => {
    const pos = await TrackPlayer.getPosition();
    const dur = await TrackPlayer.getDuration();
    await TrackPlayer.seekTo(
      dur > 0 ? Math.min(pos + e.interval, dur) : pos + e.interval
    );
  });
}

import { useState, useCallback, useRef, useEffect } from 'react';
import type { YoutubeIframeRef } from 'react-native-youtube-iframe';
import { TranscriptSegment } from '@/types';

interface UseVideoSyncReturn {
  activeSegmentIndex: number;
  /** Feed the player's position (seconds). Cheap to call several times a second. */
  setCurrentTime: (time: number) => void;
  handleSegmentPress: (startTime: number) => void;
  playerRef: React.MutableRefObject<YoutubeIframeRef | null>;
}

/** Index of the segment playing at `time`, or -1 before the first / after the last. */
function segmentIndexAt(segments: TranscriptSegment[], time: number): number {
  return segments.findIndex((segment, idx) => {
    const nextSegment = segments[idx + 1];
    const segmentEnd = nextSegment ? nextSegment.start : segment.start + segment.duration;
    return time >= segment.start && time < segmentEnd;
  });
}

export function useVideoSync(
  segments: TranscriptSegment[],
  videoId?: string
): UseVideoSyncReturn {
  const [activeSegmentIndex, setActiveSegmentIndex] = useState(-1);
  const playerRef = useRef<YoutubeIframeRef | null>(null);
  // The position is polled several times a second; keeping it in a ref means
  // the screen re-renders only when the active line actually changes.
  const timeRef = useRef(0);
  const lastVideoIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (videoId !== undefined && videoId !== lastVideoIdRef.current) {
      lastVideoIdRef.current = videoId;
      timeRef.current = 0;
      setActiveSegmentIndex(-1);
    }
  }, [videoId]);

  // New segments (another language, a translation) re-resolve the current line.
  useEffect(() => {
    setActiveSegmentIndex(segmentIndexAt(segments, timeRef.current));
  }, [segments]);

  const setCurrentTime = useCallback(
    (time: number) => {
      timeRef.current = time;
      const index = segmentIndexAt(segments, time);
      setActiveSegmentIndex((prev) => (prev === index ? prev : index));
    },
    [segments]
  );

  const handleSegmentPress = useCallback(
    (startTime: number) => {
      if (playerRef.current) {
        playerRef.current.seekTo(startTime, true);
        setCurrentTime(startTime);
      }
    },
    [setCurrentTime]
  );

  return {
    activeSegmentIndex,
    setCurrentTime,
    handleSegmentPress,
    playerRef,
  };
}

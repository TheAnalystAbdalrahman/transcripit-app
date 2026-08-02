import { useState, useCallback, useRef, useEffect } from 'react';
import { TranscriptSegment } from '@/types';

export interface UseVideoSyncOptions {
  /**
   * Playback time in milliseconds. When provided, drives the active segment instead of the
   * video player’s internal time (e.g. background audio).
   */
  externalTime?: number | null;
}

interface UseVideoSyncReturn {
  currentTime: number;
  activeSegmentIndex: number;
  setCurrentTime: (time: number) => void;
  handleSegmentPress: (startTime: number) => void;
  playerRef: React.MutableRefObject<any>;
}

export function useVideoSync(
  segments: TranscriptSegment[],
  videoId?: string,
  options?: UseVideoSyncOptions
): UseVideoSyncReturn {
  const [currentTime, setCurrentTime] = useState(0);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState(-1);
  const playerRef = useRef<any>(null);
  const lastVideoIdRef = useRef<string | undefined>(undefined);

  const externalTime = options?.externalTime;
  const effectiveTime =
    externalTime != null && Number.isFinite(externalTime)
      ? externalTime / 1000
      : currentTime;

  useEffect(() => {
    if (videoId !== undefined && videoId !== lastVideoIdRef.current) {
      lastVideoIdRef.current = videoId;
      setCurrentTime(0);
      setActiveSegmentIndex(-1);
    }
  }, [videoId]);

  useEffect(() => {
    if (segments.length === 0) {
      setActiveSegmentIndex(-1);
      return;
    }

    const index = segments.findIndex((segment, idx) => {
      const nextSegment = segments[idx + 1];
      const segmentEnd = nextSegment
        ? nextSegment.start
        : segment.start + segment.duration;

      return effectiveTime >= segment.start && effectiveTime < segmentEnd;
    });

    setActiveSegmentIndex(index);
  }, [effectiveTime, segments]);

  const handleSegmentPress = useCallback((startTime: number) => {
    if (playerRef.current) {
      playerRef.current.seekTo(startTime);
      setCurrentTime(startTime);
    }
  }, []);

  return {
    currentTime: effectiveTime,
    activeSegmentIndex,
    setCurrentTime,
    handleSegmentPress,
    playerRef,
  };
}

import { useState, useCallback, useRef, useEffect } from 'react';
import { TranscriptSegment } from '@/types';

interface UseVideoSyncReturn {
  currentTime: number;
  activeSegmentIndex: number;
  setCurrentTime: (time: number) => void;
  handleSegmentPress: (startTime: number) => void;
  playerRef: React.MutableRefObject<any>;
}

export function useVideoSync(
  segments: TranscriptSegment[],
  videoId?: string
): UseVideoSyncReturn {
  const [currentTime, setCurrentTime] = useState(0);
  const [activeSegmentIndex, setActiveSegmentIndex] = useState(-1);
  const playerRef = useRef<any>(null);
  const lastVideoIdRef = useRef<string | undefined>(undefined);

  // Previously this could be driven by an external clock (background audio).
  // With that feature removed the video player is the only time source.
  const effectiveTime = currentTime;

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

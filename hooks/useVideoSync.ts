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

      return currentTime >= segment.start && currentTime < segmentEnd;
    });

    setActiveSegmentIndex(index);
  }, [currentTime, segments]);

  const handleSegmentPress = useCallback((startTime: number) => {
    if (playerRef.current) {
      playerRef.current.seekTo(startTime);
      setCurrentTime(startTime);
    }
  }, []);

  return {
    currentTime,
    activeSegmentIndex,
    setCurrentTime,
    handleSegmentPress,
    playerRef,
  };
}

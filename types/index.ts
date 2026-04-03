export interface TranscriptSegment {
  start: number;
  duration: number;
  text: string;
}

export interface VideoTranscript {
  videoId: string;
  title: string;
  duration: string;
  thumbnail: string;
  language: string;
  segments: TranscriptSegment[];
}

export interface HistoryItem {
  videoId: string;
  title: string;
  thumbnail: string;
  duration: string;
  url: string;
  timestamp: number;
}

export interface Language {
  code: string;
  name: string;
}

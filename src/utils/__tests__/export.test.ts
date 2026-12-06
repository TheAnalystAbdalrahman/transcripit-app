import * as FileSystem from 'expo-file-system/legacy';
import { exportAsSrt, exportAsTxt, sanitizeFilename } from '@src/utils/export';
import type { VideoTranscript } from '@/types';

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  EncodingType: { UTF8: 'utf8' },
  writeAsStringAsync: jest.fn(() => Promise.resolve()),
  deleteAsync: jest.fn(() => Promise.resolve()),
  moveAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(() => Promise.resolve(true)),
  shareAsync: jest.fn(() => Promise.resolve()),
}));
jest.mock('expo-print', () => ({ printToFileAsync: jest.fn() }));

const write = FileSystem.writeAsStringAsync as jest.Mock;

/** Segments are in seconds by the time they reach export. */
const transcript: VideoTranscript = {
  videoId: 'dQw4w9WgXcQ',
  title: 'A title',
  thumbnail: '',
  duration: '1:01:05',
  language: 'en',
  segments: [
    { start: 0, duration: 2.5, text: 'First' },
    { start: 61.25, duration: 3, text: 'Second' },
    { start: 3661.9996, duration: 1, text: 'Third' },
  ],
};

beforeEach(() => {
  write.mockClear();
});

function writtenContent(): string {
  expect(write).toHaveBeenCalledTimes(1);
  return write.mock.calls[0][1] as string;
}

describe('exportAsSrt', () => {
  it('writes numbered cues with second-based timings', async () => {
    await exportAsSrt(transcript);
    const [path] = write.mock.calls[0];
    expect(path).toBe('file:///cache/A_title.srt');
    expect(writtenContent()).toBe(
      [
        '1',
        '00:00:00,000 --> 00:00:02,500',
        'First',
        '',
        '2',
        '00:01:01,250 --> 00:01:04,250',
        'Second',
        '',
        '3',
        // .9996 s rounds up to the next whole second instead of ",1000".
        '01:01:02,000 --> 01:01:03,000',
        'Third',
        '',
      ].join('\n')
    );
  });
});

describe('exportAsTxt', () => {
  it('prefixes each line with a readable timestamp', async () => {
    await exportAsTxt(transcript);
    const lines = writtenContent().split('\n');
    expect(lines.slice(-3)).toEqual(['[0:00] First', '[1:01] Second', '[1:01:01] Third']);
    expect(lines[1]).toBe('URL: https://www.youtube.com/watch?v=dQw4w9WgXcQ');
  });
});

describe('sanitizeFilename', () => {
  it.each([
    ['Hello World', 'Hello_World'],
    ['a/b\\c:d*e?f"g<h>i|j', 'abcdefghij'],
    ['%2e%2e%2fsecret#frag', '2e2e2fsecretfrag'],
    ['مرحبا بالعالم', 'مرحبا_بالعالم'],
    ['  ..hidden.. ', 'hidden'],
  ])('%p → %p', (title, expected) => {
    expect(sanitizeFilename(title, 'vid')).toBe(expected);
  });

  it('falls back to the video id when nothing is left', () => {
    expect(sanitizeFilename('///', 'vid123')).toBe('transcript_vid123');
  });

  it('caps the name at 60 code points without splitting a surrogate pair', () => {
    const name = sanitizeFilename('😀'.repeat(80), 'vid');
    expect(Array.from(name)).toHaveLength(60);
    expect(name).toBe('😀'.repeat(60));
  });
});

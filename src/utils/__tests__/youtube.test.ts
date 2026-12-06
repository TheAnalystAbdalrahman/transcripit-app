import { extractVideoId, normalizeSegmentsFromApi } from '@src/utils/youtube';

// youtube.ts imports the API client, which imports the Supabase client.
jest.mock('@src/services/supabase', () => ({ getAccessToken: jest.fn() }));

const ID = 'dQw4w9WgXcQ';

describe('extractVideoId', () => {
  it.each([
    ID,
    `https://www.youtube.com/watch?v=${ID}`,
    `https://youtube.com/watch?v=${ID}&t=42s`,
    `youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://music.youtube.com/watch?v=${ID}&list=RD`,
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=abc`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `  https://youtu.be/${ID}  `,
  ])('finds the id in %p', (input) => {
    expect(extractVideoId(input)).toBe(ID);
  });

  it.each([
    '',
    'not a url',
    'https://example.com/watch?v=dQw4w9WgXcQ',
    'https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/watch?v=short',
    'https://www.youtube.com/channel/UC123',
    'https://youtu.be/',
  ])('rejects %p', (input) => {
    expect(extractVideoId(input)).toBeNull();
  });
});

describe('normalizeSegmentsFromApi', () => {
  it('converts the API milliseconds to seconds once', () => {
    expect(
      normalizeSegmentsFromApi([
        { start: 0, duration: 1500, text: 'a' },
        { start: 90_000, duration: 4250, text: 'b' },
      ])
    ).toEqual([
      { start: 0, duration: 1.5, text: 'a' },
      { start: 90, duration: 4.25, text: 'b' },
    ]);
  });
});

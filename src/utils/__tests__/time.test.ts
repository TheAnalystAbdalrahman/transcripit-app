import {
  formatClock,
  formatSegmentTimestamp,
  formatTimeAgo,
  parseDurationToSeconds,
  shouldUseExtendedTimestamps,
} from '@src/utils/time';

describe('formatClock', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [65, '1:05'],
    [599.9, '9:59'],
    [3600, '1:00:00'],
    [3725, '1:02:05'],
    [-3, '0:00'],
  ])('%p s → %p', (input, expected) => {
    expect(formatClock(input)).toBe(expected);
  });
});

describe('parseDurationToSeconds', () => {
  it.each<[string, number | null]>([
    ['1:23:45', 5025],
    ['23:45', 1425],
    ['45', 45],
    ['12.9', 12],
    [' 3:05 ', 185],
    ['', null],
    ['abc', null],
    ['1:xx', null],
    ['1:2:3:4', null],
  ])('%p → %p', (input, expected) => {
    expect(parseDurationToSeconds(input)).toBe(expected);
  });
});

describe('formatSegmentTimestamp', () => {
  it('pads minutes and seconds under an hour', () => {
    expect(formatSegmentTimestamp(65, false)).toBe('01:05');
  });

  it('switches to hours from one hour', () => {
    expect(formatSegmentTimestamp(3725, false)).toBe('01:02:05');
  });

  it('shows hours for every line of a long video', () => {
    expect(formatSegmentTimestamp(65, true)).toBe('00:01:05');
  });

  it('treats its input as seconds, not milliseconds', () => {
    // 90 s must read 01:30. A second division by 1000 once turned this into 00:00.
    expect(formatSegmentTimestamp(90, false)).toBe('01:30');
  });
});

describe('shouldUseExtendedTimestamps', () => {
  it.each([
    ['59:59', false],
    ['1:00:00', true],
    ['3600', true],
    ['', false],
  ])('%p → %p', (label, expected) => {
    expect(shouldUseExtendedTimestamps(label)).toBe(expected);
  });
});

describe('formatTimeAgo', () => {
  const NOW = new Date('2026-06-15T12:00:00Z').getTime();

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([
    [30 * 1000, 'Just now'],
    [5 * 60 * 1000, '5m ago'],
    [3 * 3600 * 1000, '3h ago'],
    [2 * 86400 * 1000, '2d ago'],
  ])('%p ms ago → %p', (ago, expected) => {
    expect(formatTimeAgo(NOW - ago)).toBe(expected);
  });

  it('falls back to a date after a week', () => {
    const then = NOW - 10 * 86400 * 1000;
    expect(formatTimeAgo(then)).toBe(new Date(then).toLocaleDateString());
  });
});

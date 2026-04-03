export const config = {
  apiUrl: __DEV__
    ? 'http://10.0.2.2:3000/api/v1'
    : 'https://your-production-api.com/api/v1',
  maxHistoryItems: 10,
  searchDebounceMs: 300,
  cacheExpirationMs: 24 * 60 * 60 * 1000, // 24 hours
} as const;

export const typography = {
  sizes: {
    title: 24,
    heading: 18,
    body: 16,
    caption: 12,
    timestamp: 13,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
} as const;

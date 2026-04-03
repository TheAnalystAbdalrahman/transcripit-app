export const config = {
  apiUrl: __DEV__
    ? 'http://10.0.2.2:3000/api/v1'
    : 'https://your-production-api.com/api/v1',
  translateUrl: __DEV__
    ? 'http://10.0.2.2:3000/api/v1/translate'
    : 'https://your-production-api.com/api/v1/translate',
  maxHistoryItems: 10,
  searchDebounceMs: 300,
  cacheExpirationMs: 24 * 60 * 60 * 1000, // 24 hours
} as const;

/** Target languages offered in the translate UI (ISO-style codes). */
export const TRANSLATION_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'ar', name: 'Arabic' },
  { code: 'zh', name: 'Chinese' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'es', name: 'Spanish' },
  { code: 'it', name: 'Italian' },
  { code: 'ja', name: 'Japanese' },
  { code: 'ko', name: 'Korean' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'tr', name: 'Turkish' },
  { code: 'nl', name: 'Dutch' },
  { code: 'pl', name: 'Polish' },
  { code: 'uk', name: 'Ukrainian' },
  { code: 'vi', name: 'Vietnamese' },
] as const;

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

/**
 * Android emulator loopback to the host machine. Works out of the box for an
 * emulator; a physical device needs your machine's LAN address, which is what
 * EXPO_PUBLIC_API_URL is for. See .env.example.
 */
const DEFAULT_DEV_API_URL = 'http://10.0.2.2:3000/api/v1';

/**
 * EXPO_PUBLIC_* variables are inlined into the bundle at build time, so this
 * resolves once at module load.
 *
 * A release build with no API URL configured cannot work, so it fails loudly
 * here rather than issuing every request against an unreachable placeholder
 * host — the previous behaviour, which made release builds silently dead.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/+$/, '');

  if (__DEV__) return DEFAULT_DEV_API_URL;

  throw new Error(
    'EXPO_PUBLIC_API_URL is not set. Set it in the EAS build profile (or .env ' +
      'for local builds) to the deployed API base URL, e.g. ' +
      'https://api.example.com/api/v1'
  );
}

const apiUrl = resolveApiUrl();

export const config = {
  apiUrl,
  translateUrl: `${apiUrl}/translate`,
  maxHistoryItems: 10,
  searchDebounceMs: 300,
  cacheExpirationMs: 24 * 60 * 60 * 1000,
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

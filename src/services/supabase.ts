import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { secureStorageAdapter } from '@src/services/secureStorage';

/**
 * The Supabase client, or `null` when the project is not configured.
 *
 * Returning null rather than throwing is deliberate: the YouTube caption reader
 * is free, anonymous, and the product's acquisition channel. It has to keep
 * working on a build with no Supabase configuration at all, so every auth
 * surface degrades instead of taking the app down at import time.
 */

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim();

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: {
        // Sessions hold a refresh token, so they belong in the keystore rather
        // than AsyncStorage, which is plain text on a rooted device.
        storage: secureStorageAdapter,
        autoRefreshToken: true,
        persistSession: true,
        // There is no URL to parse a session out of on native; leaving this on
        // makes the client look at a `window.location` that does not exist.
        detectSessionInUrl: false,
      },
    })
  : null;

/**
 * The current access token, or null when signed out or unconfigured.
 *
 * Reads through `getSession()` rather than caching, because the client
 * refreshes tokens in the background and a cached copy goes stale silently —
 * which surfaces much later as an unexplained 401.
 */
export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

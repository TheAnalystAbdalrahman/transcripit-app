import AsyncStorage from '@react-native-async-storage/async-storage';
import { config } from '@/constants/config';
import { devToolsEnabled } from '@src/config/devTools';
import { getAccessToken } from '@src/services/supabase';

const STORAGE_KEY = '@transcripit_api_base_override';

/**
 * Runtime override for the API base URL.
 *
 * EXPO_PUBLIC_API_URL is inlined into the bundle at build time, so without this
 * every change of host means a fresh EAS build. That makes testing against an
 * emulator (10.0.2.2), a physical device (a LAN IP), and a tunnel effectively
 * impossible from one binary.
 *
 * Held in a module-level variable so call sites stay synchronous; it is hydrated
 * from storage once at startup, before the first request can be made.
 */
let override: string | null = null;

/** Trim, drop trailing slashes, and reject anything that is not an http(s) URL. */
export function normalizeBaseUrl(input: string): string | null {
  const trimmed = input.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return trimmed;
}

/** The API base URL in effect, including the /api/v1 prefix. */
export function getApiBaseUrl(): string {
  return override ?? config.apiUrl;
}

/** The value baked in at build time, shown for reference in the UI. */
export function getBundledApiBaseUrl(): string {
  return config.apiUrl;
}

export function getApiBaseOverride(): string | null {
  return override;
}

/** Endpoint for POST /translate, derived so it cannot drift from the base. */
export function getTranslateUrl(): string {
  return `${getApiBaseUrl()}/translate`;
}

/**
 * `/health` sits at the server root, outside the /api/v1 prefix, so the prefix
 * is stripped to build it.
 */
export function getHealthUrl(): string {
  return `${getApiBaseUrl().replace(/\/api\/v\d+$/, '')}/health`;
}

export async function loadApiBaseOverride(): Promise<void> {
  // Hiding the settings UI is not sufficient on its own: an override persisted
  // by an earlier development build would otherwise still be read here and
  // silently redirect a production build's traffic. Ignore stored overrides
  // outright unless this build enables developer tools.
  if (!devToolsEnabled) {
    override = null;
    return;
  }
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    override = saved ? normalizeBaseUrl(saved) : null;
  } catch {
    override = null;
  }
}

/** Persist an override, or pass null to fall back to the bundled value. */
export async function setApiBaseOverride(url: string | null): Promise<void> {
  if (!devToolsEnabled) return;
  const next = url === null ? null : normalizeBaseUrl(url);
  override = next;
  try {
    if (next === null) await AsyncStorage.removeItem(STORAGE_KEY);
    else await AsyncStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* in-memory value still applies for this session */
  }
}

/**
 * `fetch` against the API with the caller's access token attached when there is
 * one.
 *
 * Centralised so no call site can forget it. Sending the token is what lets the
 * server meter usage against the signed-in user's quota rather than a shared
 * per-IP bucket — but it stays *optional*: the YouTube reader is free and
 * anonymous, so a request with no token must still succeed, and a failure to
 * read the token must never block the request.
 */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers ?? {});
  if (!headers.has('Accept')) headers.set('Accept', 'application/json');

  try {
    const token = await getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  } catch {
    // Continue anonymously. Anything else would make a keystore hiccup look
    // like the network being down.
  }

  return await fetch(url, { ...init, headers });
}

/**
 * Three outcomes, deliberately distinct: reached and healthy, reached but the
 * server answered badly, or never reached at all. The last is the one that
 * matters most when a device cannot see a dev machine, and conflating it with a
 * bad status would hide exactly the wrong-host / blocked-port case.
 */
export type ReachabilityResult =
  | { kind: 'ok'; status: number; latencyMs: number }
  | { kind: 'bad-status'; status: number; latencyMs: number }
  | { kind: 'unreachable'; reason: string };

export async function checkReachability(timeoutMs = 8000): Promise<ReachabilityResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();
  try {
    const res = await fetch(getHealthUrl(), {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    const latencyMs = Date.now() - startedAt;
    return res.ok
      ? { kind: 'ok', status: res.status, latencyMs }
      : { kind: 'bad-status', status: res.status, latencyMs };
  } catch (e) {
    if (e instanceof Error && e.name === 'AbortError') {
      return {
        kind: 'unreachable',
        reason: `No response within ${Math.round(timeoutMs / 1000)}s. Wrong address, or a firewall is blocking the port.`,
      };
    }
    return {
      kind: 'unreachable',
      reason: 'Could not connect. Check the address and that the server is running.',
    };
  } finally {
    clearTimeout(timer);
  }
}

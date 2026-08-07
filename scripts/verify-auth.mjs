/**
 * Exercises the app's real auth path against the live project: sign up, sign in,
 * token shape, and that the token is one the API's ES256/JWKS verifier accepts.
 *
 * The chunked SecureStore adapter cannot run outside React Native, so a
 * behaviourally equivalent in-memory adapter stands in — the point here is the
 * auth round trip and token validity, not the keystore.
 */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { createRemoteJWKSet, jwtVerify, decodeJwt } from 'jose';

function envOf(path, keys) {
  const map = {};
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (m) map[m[1]] = m[2].trim();
  }
  const missing = keys.filter((k) => !map[k]);
  if (missing.length) throw new Error(`${path} missing: ${missing.join(', ')}`);
  return map;
}

const app = envOf('.env', [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
]);
const api = envOf('../transcript-api/.env', ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY']);

const URL_ = app.EXPO_PUBLIC_SUPABASE_URL;
const results = [];
const check = (name, pass, detail = '') => {
  results.push({ name, pass });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};

// Mirrors secureStorageAdapter's contract without the native keystore.
const mem = new Map();
const memoryAdapter = {
  getItem: async (k) => mem.get(k) ?? null,
  setItem: async (k, v) => void mem.set(k, v),
  removeItem: async (k) => void mem.delete(k),
};

const client = createClient(URL_, app.EXPO_PUBLIC_SUPABASE_ANON_KEY, {
  auth: {
    storage: memoryAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

const admin = createClient(api.SUPABASE_URL, api.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

// The hosted project validates that a signup address is deliverable, so it
// refuses example.com (RFC 2606 reserved) and any domain that does not resolve.
// A throwaway address therefore cannot go through client signUp; the user is
// admin-created instead, which skips that check. Client signup itself is
// covered by the app's own validation and by the real thing on a device.
const email = `authflow${Date.now()}@transcriptit-verify.dev`;
const password = `Tr4nscript!${Math.random().toString(36).slice(2, 10)}`;

const { data: created, error: createErr } = await admin.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
});
check('a test account can be provisioned', !createErr, createErr?.message ?? '');
const up = { user: created?.user };

// Sign in through the anon client, exactly as the app does.
const { data: inData, error: inErr } = await client.auth.signInWithPassword({ email, password });
check('sign in succeeds', !inErr, inErr?.message ?? '');

// The session must reach the storage adapter, or it is lost on relaunch.
check('session written to storage', mem.size > 0, `${mem.size} key(s)`);

const token = inData?.session?.access_token;
check('an access token is issued', Boolean(token));

if (token) {
  const claims = decodeJwt(token);
  check('token audience is "authenticated"', claims.aud === 'authenticated', String(claims.aud));
  check('token issuer matches the project', claims.iss === `${URL_}/auth/v1`, String(claims.iss));
  check('token carries a subject', typeof claims.sub === 'string' && claims.sub.length > 0);

  // 4. THE ONE THAT MATTERS: the API's verifier must accept this exact token.
  const keys = createRemoteJWKSet(new URL(`${URL_}/auth/v1/.well-known/jwks.json`));
  try {
    const { payload } = await jwtVerify(token, keys, {
      algorithms: ['ES256'],
      issuer: `${URL_}/auth/v1`,
      audience: 'authenticated',
    });
    check("the API's ES256/JWKS verifier accepts it", payload.sub === claims.sub);
  } catch (e) {
    check("the API's ES256/JWKS verifier accepts it", false, e.code ?? e.message);
  }
}

// 5. Sign out clears the store.
await client.auth.signOut();
const stillHasSession = [...mem.values()].some((v) => String(v).includes('access_token'));
check('sign out clears the stored session', !stillHasSession);

// Clean up the throwaway user.
if (up?.user?.id) await admin.auth.admin.deleteUser(up.user.id);

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
if (failed.length) {
  console.log('FAILURES: ' + failed.map((f) => f.name).join('; '));
  process.exit(1);
}

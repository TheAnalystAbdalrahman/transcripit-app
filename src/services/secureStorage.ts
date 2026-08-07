import * as SecureStore from 'expo-secure-store';

/**
 * A SecureStore-backed storage adapter for the Supabase auth client.
 *
 * Two problems have to be solved for this to be reliable.
 *
 * SIZE. Android's keystore rejects values beyond roughly 2 KB, and a Supabase
 * session — access token, refresh token, and the full user object with its
 * metadata — routinely exceeds that. The failure is quiet and awful: the write
 * fails, nothing is persisted, and the user is silently signed out on next
 * launch with no error to explain it. Values are therefore split across
 * numbered chunks and reassembled on read.
 *
 * KEY CHARSET. SecureStore only accepts `[A-Za-z0-9._-]`. Supabase's own keys
 * (`sb-<ref>-auth-token`) already comply, but a key is sanitised anyway so a
 * future caller cannot break persistence with a colon.
 */

/** Comfortably under Android's limit, leaving room for the key and overhead. */
const CHUNK_SIZE = 1536;

/** Marks a chunked value and records how many parts to expect. */
const CHUNK_PREFIX = '__chunked__:';

/** SecureStore rejects anything outside this set. */
function safeKey(key: string): string {
  return key.replace(/[^A-Za-z0-9._-]/g, '_');
}

function chunkKey(key: string, index: number): string {
  return `${safeKey(key)}.${index}`;
}

/**
 * Remove a value's chunks. `count` is what the marker claimed; a few extra are
 * swept beyond it so a value that shrank from more chunks to fewer cannot leave
 * orphans behind that a later, longer value would read as its own.
 */
async function deleteChunks(key: string, count: number): Promise<void> {
  const upTo = count + 4;
  for (let i = 0; i < upTo; i += 1) {
    try {
      await SecureStore.deleteItemAsync(chunkKey(key, i));
    } catch {
      /* already gone */
    }
  }
}

export const secureStorageAdapter = {
  async getItem(key: string): Promise<string | null> {
    const k = safeKey(key);
    let head: string | null;
    try {
      head = await SecureStore.getItemAsync(k);
    } catch {
      // A keystore that cannot be read is indistinguishable from a signed-out
      // user as far as the caller is concerned, and throwing here would take
      // the whole app down at startup.
      return null;
    }
    if (head === null) return null;
    if (!head.startsWith(CHUNK_PREFIX)) return head;

    const count = Number.parseInt(head.slice(CHUNK_PREFIX.length), 10);
    if (!Number.isFinite(count) || count <= 0) return null;

    const parts: string[] = [];
    for (let i = 0; i < count; i += 1) {
      const part = await SecureStore.getItemAsync(chunkKey(key, i)).catch(() => null);
      // A missing chunk means the value is unusable; returning a truncated
      // session would be worse than reporting none.
      if (part === null) return null;
      parts.push(part);
    }
    return parts.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    const k = safeKey(key);

    // Clear any previous chunks first, so switching between a chunked and an
    // unchunked value cannot leave stale parts behind.
    const previous = await SecureStore.getItemAsync(k).catch(() => null);
    if (previous?.startsWith(CHUNK_PREFIX)) {
      await deleteChunks(key, Number.parseInt(previous.slice(CHUNK_PREFIX.length), 10) || 0);
    }

    if (value.length <= CHUNK_SIZE) {
      await SecureStore.setItemAsync(k, value);
      return;
    }

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) {
      chunks.push(value.slice(i, i + CHUNK_SIZE));
    }
    // Chunks are written before the marker, so an interrupted write leaves the
    // old value readable rather than a marker pointing at parts that do not
    // exist yet.
    for (let i = 0; i < chunks.length; i += 1) {
      await SecureStore.setItemAsync(chunkKey(key, i), chunks[i] as string);
    }
    await SecureStore.setItemAsync(k, `${CHUNK_PREFIX}${chunks.length}`);
  },

  async removeItem(key: string): Promise<void> {
    const k = safeKey(key);
    const head = await SecureStore.getItemAsync(k).catch(() => null);
    if (head?.startsWith(CHUNK_PREFIX)) {
      await deleteChunks(key, Number.parseInt(head.slice(CHUNK_PREFIX.length), 10) || 0);
    }
    await SecureStore.deleteItemAsync(k).catch(() => {
      /* already gone */
    });
  },
};

/** Exported for tests. */
export const __internals = { CHUNK_SIZE, CHUNK_PREFIX, safeKey, chunkKey };

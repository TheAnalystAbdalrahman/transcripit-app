import { secureStorageAdapter, __internals } from '@src/services/secureStorage';

// "mock" prefix: jest.mock factories may only reference variables named so.
const mockStore = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn((k: string) => Promise.resolve(mockStore.get(k) ?? null)),
  setItemAsync: jest.fn((k: string, v: string) => {
    if (!/^[A-Za-z0-9._-]+$/.test(k)) return Promise.reject(new Error(`bad key ${k}`));
    mockStore.set(k, v);
    return Promise.resolve();
  }),
  deleteItemAsync: jest.fn((k: string) => {
    mockStore.delete(k);
    return Promise.resolve();
  }),
}));

const { CHUNK_SIZE, CHUNK_PREFIX } = __internals;

beforeEach(() => {
  mockStore.clear();
});

describe('secureStorageAdapter', () => {
  it('stores a short value under one key', async () => {
    await secureStorageAdapter.setItem('sb-ref-auth-token', 'short');
    expect(mockStore.size).toBe(1);
    expect(await secureStorageAdapter.getItem('sb-ref-auth-token')).toBe('short');
  });

  it('splits a long value into chunks and reassembles it', async () => {
    const value = 'x'.repeat(CHUNK_SIZE * 2 + 10);
    await secureStorageAdapter.setItem('key', value);
    expect(mockStore.get('key')).toBe(`${CHUNK_PREFIX}3`);
    expect(await secureStorageAdapter.getItem('key')).toBe(value);
  });

  it('leaves no stale chunks when a long value is replaced by a short one', async () => {
    await secureStorageAdapter.setItem('key', 'y'.repeat(CHUNK_SIZE * 3));
    await secureStorageAdapter.setItem('key', 'short');
    expect([...mockStore.keys()]).toEqual(['key']);
    expect(await secureStorageAdapter.getItem('key')).toBe('short');
  });

  it('reports no value when a chunk is missing', async () => {
    await secureStorageAdapter.setItem('key', 'z'.repeat(CHUNK_SIZE * 2));
    mockStore.delete('key.1');
    expect(await secureStorageAdapter.getItem('key')).toBeNull();
  });

  it('removes the marker and every chunk', async () => {
    await secureStorageAdapter.setItem('key', 'w'.repeat(CHUNK_SIZE * 2));
    await secureStorageAdapter.removeItem('key');
    expect(mockStore.size).toBe(0);
  });

  it('sanitises keys SecureStore would reject', async () => {
    await secureStorageAdapter.setItem('a:b/c', 'v');
    expect(mockStore.get('a_b_c')).toBe('v');
    expect(await secureStorageAdapter.getItem('a:b/c')).toBe('v');
  });
});

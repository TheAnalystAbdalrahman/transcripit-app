import { normalizeBaseUrl } from '@src/services/apiBase';

// The API client imports the Supabase client; jest.mock is hoisted above the import.
jest.mock('@src/services/supabase', () => ({ getAccessToken: jest.fn() }));

describe('normalizeBaseUrl', () => {
  it.each([
    ['https://api.example.com/api/v1', 'https://api.example.com/api/v1'],
    ['  https://api.example.com/api/v1///  ', 'https://api.example.com/api/v1'],
    ['http://10.0.2.2:3000/api/v1/', 'http://10.0.2.2:3000/api/v1'],
  ])('%p → %p', (input, expected) => {
    expect(normalizeBaseUrl(input)).toBe(expected);
  });

  it.each(['', '   ', 'not a url', 'ftp://api.example.com', 'javascript:alert(1)'])(
    'rejects %p',
    (input) => {
      expect(normalizeBaseUrl(input)).toBeNull();
    }
  );
});

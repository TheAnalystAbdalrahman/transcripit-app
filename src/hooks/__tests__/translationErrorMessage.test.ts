import { translationErrorMessage } from '@src/hooks/useTranslation';

// The API client imports the Supabase client; jest.mock is hoisted above the import.
jest.mock('@src/services/supabase', () => ({ getAccessToken: jest.fn() }));

describe('translationErrorMessage', () => {
  it.each(['QUOTA_EXCEEDED', 'ENTITLEMENT_EXPIRED', 'NO_ENTITLEMENT'])(
    'passes the server message through for %s',
    (code) => {
      const message = 'You have used your monthly allowance. It resets on 1 July.';
      expect(translationErrorMessage(403, { error: code, message })).toBe(message);
    }
  );

  it.each<[number, unknown, RegExp]>([
    [504, null, /took too long/],
    [500, { error: 'TRANSLATE_TIMEOUT' }, /took too long/],
    [400, {}, /Invalid translation request/],
    [429, {}, /Too many translation requests/],
    [502, {}, /temporarily unavailable/],
    [503, 'not json', /temporarily unavailable/],
    [500, {}, /^Translation failed/],
  ])('status %p, body %p', (status, body, expected) => {
    expect(translationErrorMessage(status, body)).toMatch(expected);
  });

  it('ignores a message that comes without a quota code', () => {
    expect(translationErrorMessage(500, { message: 'stack trace here' })).toBe(
      'Translation failed. Please try again.'
    );
  });

  it('never shows a status code', () => {
    for (const status of [400, 401, 403, 429, 500, 502, 503, 504]) {
      expect(translationErrorMessage(status, {})).not.toMatch(/\d{3}/);
    }
  });
});

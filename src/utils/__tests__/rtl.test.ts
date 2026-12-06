import { isRTL } from '@src/utils/rtl';

describe('isRTL', () => {
  it.each([
    ['مرحبا', true],
    ['שלום', true],
    ['ܫܠܡܐ', true],
    ['Hello مرحبا', true],
    ['Hello', false],
    ['こんにちは', false],
    ['Привет', false],
    ['', false],
  ])('%p → %p', (text, expected) => {
    expect(isRTL(text)).toBe(expected);
  });
});

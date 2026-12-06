/** Hebrew, Arabic, Syriac, Thaana and the Arabic/Hebrew presentation forms. */
const RTL_CHARS = /[֑-߿יִ-﷽ﹰ-ﻼ]/;

/** True when the text contains right-to-left script and should be laid out RTL. */
export function isRTL(text: string): boolean {
  return RTL_CHARS.test(text);
}

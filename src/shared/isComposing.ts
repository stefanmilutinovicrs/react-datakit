import type { KeyboardEvent } from 'react';

/** True for a key that an input method (Japanese, Chinese, Korean…) uses, e.g. the Enter that confirms its text. */
export function isComposing({ nativeEvent }: KeyboardEvent): boolean {
  // Safari ends the composition before the keydown that confirms it, and marks that one only with keyCode 229:
  // https://bugs.webkit.org/show_bug.cgi?id=165004
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- nothing else marks that keydown
  return nativeEvent.isComposing || nativeEvent.keyCode === 229;
}

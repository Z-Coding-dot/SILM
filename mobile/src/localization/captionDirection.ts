import type { TextStyle } from 'react-native';

const rtl: TextStyle = { writingDirection: 'rtl', textAlign: 'right' };
const ltr: TextStyle = { writingDirection: 'ltr', textAlign: 'left' };

// Use the first letter, ignoring leading emoji, punctuation and numbers.
// Explicit ranges also work on Android runtimes without Unicode property escapes.
const arabicLetter =
  /[\u0620-\u063f\u0641-\u064a\u066e-\u066f\u0671-\u06d3\u06d5\u06ee-\u06ef\u06fa-\u06fc\u06ff\u0750-\u077f\u0870-\u0887\u08a0-\u08c9\ufb50-\ufd3d\ufd50-\ufd8f\ufd92-\ufdc7\ufe70-\ufefc]/;
const otherLetter =
  /[A-Za-z\u00c0-\u02af\u0370-\u052f\u0904-\u1fff\u3041-\u30ff\u3400-\u9fff\uac00-\ud7af]/;

export function captionDirection(text?: string | null): TextStyle {
  for (const char of text ?? '') {
    if (arabicLetter.test(char)) return rtl;
    if (otherLetter.test(char)) return ltr;
  }
  return ltr;
}

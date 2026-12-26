/** The alphabets, and the letters of them that the games ask. */

export const ALPHABET = {
  et: Array.from('ABCDEFGHIJKLMNOPQRSŠZŽTUVWÕÄÖÜXY'),
  en: Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'),
} as const;

/** Letters of foreign words, which a child meets last. */
export const FOREIGN: Readonly<Record<keyof typeof ALPHABET, string>> = { et: 'CFŠZŽ', en: '' };

/** Estonian without the letters that only names have. */
export const LETTERS: Readonly<Record<keyof typeof ALPHABET, readonly string[]>> = {
  et: ALPHABET.et.filter((letter) => !'QWXY'.includes(letter)),
  en: ALPHABET.en,
};

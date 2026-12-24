/**
 * What an Estonian word is misspelled in: a place of it with what belongs there and what children
 * write there instead. The rules are for the words of `words_et.ts`, which have no exceptions to them.
 */
import { estonianWords, type EstonianWord } from './words_et';

export type SpellingKind =
  /** k or g, p or b, t or d. */
  | 'stop'
  /** h at the start, or no h. */
  | 'h'
  /** A long vowel or a short one, a long consonant or a short one. */
  | 'length'
  /** k, p or t beside another consonant. */
  | 'cluster'
  /** h before a consonant, and the long s after one. */
  | 'hidden';

export interface Gap {
  kind: SpellingKind;
  /** The gap's first letter in the word, and what stands there. */
  at: number;
  text: string;
  /** What is written there instead. */
  rivals: string[];
}

export interface SpelledWord {
  /** In small letters. */
  word: string;
  picture: string;
  gaps: Gap[];
}

const VOWEL = /[aeiouõäöü]/;
const STOPS: Readonly<Record<string, readonly [weak: string, strong: string]>> = {
  g: ['g', 'k'],
  k: ['g', 'k'],
  b: ['b', 'p'],
  p: ['b', 'p'],
  d: ['d', 't'],
  t: ['d', 't'],
};
/** Consonants that a word has both short and long. */
const LONG = /[lmnrsš]/;

const stopRivals = (text: string, initial: boolean): string[] => {
  const [weak, strong] = STOPS[text.charAt(0)]!;
  const all = initial ? [weak, strong] : [weak, strong, strong + strong];
  return all.filter((one) => one !== text);
};

/** The gaps of one word that is no compound, or of one part of it. */
function gapsOf(part: string, from: number): Gap[] {
  const gaps: Gap[] = [];
  const add = (kind: SpellingKind, at: number, text: string, rivals: string[]) =>
    gaps.push({ kind, at: from + at, text, rivals });
  const runs = [...part.matchAll(/[aeiouõäöü]+|[^aeiouõäöü]+/g)].map((match) => ({
    text: match[0],
    at: match.index,
  }));

  const [first = '', second = ''] = part;
  if (first === 'h' && VOWEL.test(second)) add('h', 0, first + second, [second]);
  if (VOWEL.test(first)) add('h', 0, first, [`h${first}`]);

  runs.forEach(({ text, at }, i) => {
    const [letter = ''] = text;
    const long = text.length === 2 && text === letter + letter;
    const next = runs[i + 1]?.text ?? '';
    if (VOWEL.test(letter)) {
      // Other vowels side by side are a diphthong, which has no length to choose.
      if (!next || (text.length > 1 && !long)) return;
      if (long || at < 2) add('length', at, text, [long ? letter : letter + letter]);
      if (!long && next.length > 1 && next.startsWith('h'))
        add('hidden', at, `${letter}h`, [letter, letter + letter]);
      return;
    }
    if (text.length === 1 || long) {
      const stop = letter in STOPS;
      // At the start only a weak one is in doubt: native words have none there.
      if (at === 0) {
        if (/[gbd]/.test(letter)) add('stop', at, text, stopRivals(text, true));
      } else if (stop) {
        add(long ? 'length' : 'stop', at, text, stopRivals(text, false));
      } else if (LONG.test(letter) && (long || i === 1)) {
        add('length', at, text, [long ? letter : letter + letter]);
      }
      return;
    }
    // Several consonants side by side.
    for (const { 0: stop, index } of text.matchAll(/[gkbpdt]+/g)) {
      if (stop.length === 1)
        add('cluster', at + index, stop, stopRivals(stop, at === 0 && index === 0));
    }
    if (/[^s]ss$/.test(text)) add('hidden', at + text.length - 2, 'ss', ['s', 'z']);
  });
  return gaps;
}

const lowered = (word: EstonianWord): SpelledWord => {
  let from = 0;
  const gaps = word.parts.flatMap((part, i) => {
    const own = gapsOf(part.toLowerCase(), from).filter(({ kind }) => kind !== 'h' || i === 0);
    from += part.length;
    return own;
  });
  return { word: word.word.toLowerCase(), picture: word.picture, gaps };
};

let spelled: readonly SpelledWord[] | undefined;
/** Worked out when first asked for, since most rounds never do. */
export const spelledWords = (): readonly SpelledWord[] => (spelled ??= estonianWords.map(lowered));

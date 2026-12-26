import { ALPHABET, FOREIGN, LETTERS } from '../../curriculum/packs/language/alphabet';
import { stageAt } from '../../curriculum/levelLadder';
import type { LocaleCode } from '../../curriculum/types';
import { nothingMet, restedFirst, type Rested } from '../../engine/rested';
import { shuffle, uid } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type { GeneratorContext, LetterMatchProblem, RngFunction } from '../../types/game';

/** The small letters a child takes for this one by its shape. */
export const LOOK_ALIKES: Readonly<Record<string, string>> = {
  a: 'äo',
  ä: 'aö',
  b: 'dph',
  c: 'eo',
  d: 'bpa',
  e: 'cao',
  f: 'tl',
  g: 'jpy',
  h: 'nbk',
  i: 'jl',
  j: 'ig',
  k: 'hlt',
  l: 'itj',
  m: 'nu',
  n: 'mhu',
  o: 'öõc',
  õ: 'oöä',
  ö: 'oõä',
  p: 'bdg',
  q: 'pgd',
  r: 'nt',
  s: 'šz',
  š: 'sž',
  t: 'flr',
  u: 'ünv',
  ü: 'uö',
  v: 'uy',
  w: 'vm',
  x: 'kz',
  y: 'vg',
  z: 'žs',
  ž: 'zš',
};

/** Where a stretch of the alphabet has its missing letters; the rest lie on the log. */
interface Stretch {
  letters: number;
  missing: readonly number[];
}

/** The last one a level reaches: what comes next, what lies between, then what comes before. */
const STRETCHES: readonly ({ fromLevel: number } & Stretch)[] = [
  { fromLevel: 9, letters: 3, missing: [2] },
  { fromLevel: 11, letters: 3, missing: [1, 2] },
  { fromLevel: 13, letters: 3, missing: [1] },
  { fromLevel: 15, letters: 4, missing: [1, 2] },
  { fromLevel: 17, letters: 3, missing: [0] },
  { fromLevel: 19, letters: 3, missing: [0, 1] },
];
const LOOK_ALIKE_FROM_LEVEL = 5;
const optionsAt = (level: number) => (level <= 2 ? 3 : 4);
/** How far in the alphabet a wrong letter is looked for. */
const NEAR = 4;

function dealPair(
  level: number,
  language: LocaleCode,
  rng: RngFunction,
  rested: Rested,
): Omit<LetterMatchProblem, 'type' | 'uid'> {
  const letters = LETTERS[language].filter(
    (letter) => level >= LOOK_ALIKE_FROM_LEVEL || !FOREIGN[language].includes(letter),
  );
  const [capital = 'A'] = restedFirst(letters, (letter) => letter, rested, rng);
  const small = capital.toLowerCase();
  const others = shuffle(
    letters.map((letter) => letter.toLowerCase()).filter((letter) => letter !== small),
    rng,
  );
  if (level >= LOOK_ALIKE_FROM_LEVEL) {
    const like = LOOK_ALIKES[small] ?? '';
    const near = like + Array.from(like, (letter) => LOOK_ALIKES[letter] ?? '').join('');
    const rank = (letter: string) => (near.includes(letter) ? near.indexOf(letter) : near.length);
    others.sort((a, b) => rank(a) - rank(b));
  }
  return {
    display: capital,
    parts: [small],
    given: [],
    options: shuffle([small, ...others.slice(0, optionsAt(level) - 1)], rng),
  };
}

/** Every stretch of so many letters that a child knows to follow each other. */
function stretchesOf(language: LocaleCode, length: number): string[] {
  const all = ALPHABET[language];
  return all.flatMap((_, i) => {
    const stretch = all.slice(i, i + length);
    return stretch.length === length &&
      stretch.every((letter) => LETTERS[language].includes(letter))
      ? [stretch.join('')]
      : [];
  });
}

function dealStretch(
  { letters, missing }: Stretch,
  language: LocaleCode,
  rng: RngFunction,
  rested: Rested,
): Omit<LetterMatchProblem, 'type' | 'uid'> {
  const given = Array.from({ length: letters }, (_, i) => i).filter((i) => !missing.includes(i));
  const nameOf = (stretch: string) => stretchName(Array.from(stretch), given);
  const [stretch = ''] = restedFirst(stretchesOf(language, letters), nameOf, rested, rng);
  const parts = Array.from(stretch);
  const at = LETTERS[language].indexOf(parts[0] ?? '');
  const near = LETTERS[language].slice(Math.max(0, at - NEAR), at + letters + NEAR);
  const rivals = shuffle(
    near.filter((letter) => !parts.includes(letter)),
    rng,
  );
  const answers = missing.map((place) => parts[place] ?? '');
  return {
    parts,
    given,
    options: shuffle([...answers, ...rivals.slice(0, 5 - answers.length)], rng),
  };
}

/** What a learner has met of the alphabet, its missing letters as gaps: `K_M`. */
export const stretchName = (parts: readonly string[], given: readonly number[]): string =>
  parts.map((letter, place) => (given.includes(place) ? letter : '_')).join('');

/**
 * letter_match generator. Mechanic: letters laid on the log. Up to level 8 the small one of a
 * capital, from level 5 among letters that look like it and with those of foreign words; from level 9 what is missing in a stretch
 * of the alphabet.
 */
export function generateLetterMatch(
  level: number,
  rng: RngFunction = Math.random,
  { rested = nothingMet() }: GeneratorContext = {},
): LetterMatchProblem {
  const language = getLocale();
  const stretch = stageAt(STRETCHES, level);
  return {
    type: 'letter_match',
    uid: uid(rng),
    ...(stretch
      ? dealStretch(stretch, language, rng, rested)
      : dealPair(level, language, rng, rested)),
  };
}

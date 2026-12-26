import { getPackItemsForLocale } from '../../curriculum';
import { stageAt } from '../../curriculum/levelLadder';
import type { LocaleCode } from '../../curriculum/types';
import { LANGUAGE_VOCABULARY_SKILL } from '../../curriculum/skills/language';
import type { VocabularyWord } from '../../curriculum/packs/language/types';
import { LETTERS } from '../../curriculum/packs/language/alphabet';
import { shuffleApart } from '../../engine/laying';
import { nothingMet, restedFirst } from '../../engine/rested';
import { uid } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type {
  GeneratorContext,
  LetterObject,
  RngFunction,
  WordBuilderProblem,
} from '../../types/game';
import { applyLetterCase } from '../letterCase';
import { dealSpelling, SPELLING_FROM } from './spelling';

/**
 * Add distractor letters (visually / phonetically similar where possible) to a
 * Word Builder letter pool so higher levels can't be solved by elimination.
 */
function addDistractorLetters(
  correctLetters: LetterObject[],
  count: number,
  language: LocaleCode,
  rng: RngFunction,
): LetterObject[] {
  if (count === 0) return correctLetters;

  const distractors: LetterObject[] = [];
  const correctCharsRaw = correctLetters.map((l) => l.char);
  const hasUpper = correctCharsRaw.some((c) => c !== c.toLowerCase());
  const hasLower = correctCharsRaw.some((c) => c !== c.toUpperCase());
  const isTitleCase =
    correctCharsRaw.length > 0 &&
    correctCharsRaw[0] !== undefined &&
    correctCharsRaw[0] === correctCharsRaw[0].toUpperCase() &&
    correctCharsRaw.slice(1).every((c) => c === c.toLowerCase());
  const caseStyle: 'upper' | 'lower' | 'title' | 'mixed' = !hasLower
    ? 'upper'
    : !hasUpper
      ? 'lower'
      : isTitleCase
        ? 'title'
        : 'mixed';

  // Define visually and phonetically similar letters
  const similarLetters: Record<string, string[]> =
    language === 'en'
      ? {
          // English similar letters
          A: ['E', 'O', 'H'],
          B: ['D', 'P', 'R'],
          C: ['G', 'O', 'Q'],
          D: ['B', 'O', 'P'],
          E: ['F', 'A', 'B'],
          F: ['E', 'T', 'P'],
          G: ['C', 'O', 'Q'],
          H: ['N', 'K', 'A'],
          I: ['L', 'J', 'T'],
          J: ['I', 'L', 'T'],
          K: ['H', 'R', 'X'],
          L: ['I', 'T', 'J'],
          M: ['N', 'W', 'H'],
          N: ['M', 'H', 'R'],
          O: ['Q', 'C', 'G'],
          P: ['B', 'D', 'R'],
          Q: ['O', 'C', 'G'],
          R: ['P', 'B', 'K'],
          S: ['Z', 'C', 'G'],
          T: ['F', 'I', 'L'],
          U: ['V', 'W', 'Y'],
          V: ['U', 'Y', 'W'],
          W: ['M', 'V', 'U'],
          X: ['K', 'Y', 'Z'],
          Y: ['V', 'U', 'T'],
          Z: ['S', 'X', 'N'],
        }
      : {
          // Estonian similar letters
          A: ['Ä', 'E', 'O'],
          Ä: ['A', 'E', 'Ö'],
          E: ['A', 'Ä', 'I'],
          I: ['E', 'L', 'J'],
          O: ['Ö', 'A', 'Q'],
          Ö: ['O', 'Ü', 'Õ'],
          U: ['Ü', 'V', 'Y'],
          Ü: ['U', 'Ö', 'Y'],
          Õ: ['O', 'Ö', 'A'],
          K: ['G', 'H', 'R'],
          G: ['K', 'Q', 'C'],
          P: ['B', 'R', 'D'],
          B: ['P', 'D', 'R'],
          T: ['D', 'L', 'F'],
          D: ['T', 'B', 'P'],
          S: ['Z', 'Š', 'C'],
          Š: ['S', 'Z', 'Ž'],
          Z: ['S', 'Ž', 'Š'],
          Ž: ['Z', 'Š', 'S'],
          L: ['I', 'T', 'J'],
          R: ['K', 'P', 'N'],
          M: ['N', 'W', 'H'],
          N: ['M', 'R', 'H'],
        };

  const correctChars = correctCharsRaw.map((c) => c.toUpperCase());
  const availableLetters = LETTERS[language];

  for (let i = 0; i < count; i++) {
    let distractor: string = availableLetters[0] ?? 'A';

    // Try to find a visually/phonetically similar letter
    if (correctChars.length > 0 && rng() > 0.3) {
      const targetChar = correctChars[Math.floor(rng() * correctChars.length)];
      if (!targetChar) {
        // Fallback to random letter
        const randomLetter = availableLetters[Math.floor(rng() * availableLetters.length)];
        if (randomLetter) {
          distractor = randomLetter;
        }
      } else {
        const similar = similarLetters[targetChar];
        if (similar && similar.length > 0) {
          distractor = similar[Math.floor(rng() * similar.length)] as string;
        } else {
          // Fallback to random letter
          const randomLetter = availableLetters[Math.floor(rng() * availableLetters.length)];
          if (randomLetter) {
            distractor = randomLetter;
          }
        }
      }
    } else {
      // Random letter from alphabet
      const randomLetter = availableLetters[Math.floor(rng() * availableLetters.length)];
      if (randomLetter) {
        distractor = randomLetter;
      }
    }

    // Ensure we don't add a letter that's already in the correct set
    let attempts = 0;
    while (distractor && correctChars.includes(distractor.toUpperCase()) && attempts < 20) {
      const newDistractor = availableLetters[Math.floor(rng() * availableLetters.length)];
      if (newDistractor) {
        distractor = newDistractor;
      }
      attempts++;
    }
    if (!distractor) {
      distractor = availableLetters[0] ?? 'A';
    }

    let displayChar: string;
    if (caseStyle === 'upper') {
      displayChar = distractor.toUpperCase();
    } else if (caseStyle === 'lower' || caseStyle === 'title') {
      displayChar = distractor.toLowerCase();
    } else {
      displayChar = rng() > 0.5 ? distractor.toUpperCase() : distractor.toLowerCase();
    }

    distractors.push({
      char: displayChar,
      id: `distractor-${i}-${uid(rng)}`,
    });
  }

  return [...correctLetters, ...distractors];
}

/** How many letters the words have from a level on. */
const LENGTHS: Readonly<
  Record<LocaleCode, readonly { fromLevel: number; letters: readonly number[] }[]>
> = {
  et: [
    { fromLevel: 1, letters: [3, 4] },
    { fromLevel: 5, letters: [5] },
    { fromLevel: 7, letters: [6] },
  ],
  en: [
    { fromLevel: 1, letters: [3] },
    { fromLevel: 3, letters: [4] },
    { fromLevel: 5, letters: [5] },
    { fromLevel: 8, letters: [6] },
    { fromLevel: 10, letters: [7] },
  ],
};
/** Up to here Estonian words have no letters with dots. */
const PLAIN_TO = 2;

function wordsAt(words: readonly VocabularyWord[], level: number, language: LocaleCode) {
  const { letters } = stageAt(LENGTHS[language], level)!;
  return words.filter(
    ({ w }) => letters.includes(w.length) && (level > PLAIN_TO || !/[ŠŽÕÄÖÜ]/.test(w)),
  );
}

const extraAt = (level: number) =>
  level <= 2 ? 0 : level <= 4 ? 1 : level <= 6 ? 2 : level <= 12 ? 3 : 4;

/** From here on a long word starts with nothing on the log. */
const ALL_ALONE_FROM = 10;

/**
 * word_builder generator. Mechanic: order scrambled letters into the target
 * word, with similar-letter distractors and pre-filled anchors for long words;
 * in Estonian, spelling from level 9. Content: LANGUAGE_VOCABULARY_SKILL locale word packs.
 */
export function generateWordBuilder(
  level: number,
  rng: RngFunction = Math.random,
  { rested = nothingMet() }: GeneratorContext = {},
): WordBuilderProblem {
  const locale = getLocale();
  if (locale === 'et' && level >= SPELLING_FROM) return dealSpelling(level, rng, rested);
  const words = getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, locale);
  const [wordObj] = restedFirst(wordsAt(words, level, locale), ({ w }) => w, rested, rng);
  if (!wordObj) {
    throw new Error('No word found for word_builder game');
  }

  // Apply letter case transformation based on level
  const displayWord = applyLetterCase(wordObj.w, level);

  // Generate letter objects
  let letters: LetterObject[] = displayWord.split('').map((c, i) => ({
    char: c,
    id: `char-${i}-${uid(rng)}`,
  }));

  const distractorCount = extraAt(level);
  if (distractorCount > 0) {
    letters = addDistractorLetters(letters, distractorCount, locale, rng);
  }

  // A long word starts with its first letter, until the child can do without it.
  const given = displayWord.length >= 6 && level < ALL_ALONE_FROM ? 1 : 0;
  const shuffled = [
    ...letters.slice(0, given),
    ...shuffleApart(letters.slice(given), displayWord.length - given, ({ char }) => char, rng),
  ];

  return {
    type: 'word_builder',
    target: displayWord,
    emoji: wordObj.e,
    shuffled,
    preFilledPositions: given ? [0] : undefined,
    uid: uid(rng),
  };
}

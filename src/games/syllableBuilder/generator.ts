import { getPackItemsForLocale } from '../../curriculum';
import { LANGUAGE_SYLLABIFICATION_SKILL } from '../../curriculum/skills/language';
import { getSyllableWordsForLevel, type SyllableWord } from '../../curriculum/packs/language/types';
import { shuffleApart } from '../../engine/laying';
import { nothingMet, restedFirst } from '../../engine/rested';
import { shuffle, uid } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type { GeneratorContext, RngFunction, SyllableBuilderProblem } from '../../types/game';
import { CAPITALS_TO } from '../letterCase';

const wordOf = ({ syllables }: SyllableWord): string => syllables.join('');

/**
 * Syllables that no word needs, so that the last block does not find its place by itself. Two
 * blocks alone always lie reversed, so the two-syllable levels get one too; 5-8 have none, to
 * leave the three-syllable words alone for a while.
 */
const extraAt = (level: number) => (level < 5 ? 1 : level < 9 ? 0 : level < 17 ? 1 : 2);

/** Syllables of other words, those that share a letter with this one's first. */
function extraSyllables(
  { syllables }: SyllableWord,
  words: readonly SyllableWord[],
  count: number,
  rng: RngFunction,
): string[] {
  if (count === 0) return [];
  const letters = new Set(syllables.join(''));
  const others = new Set(words.flatMap((word) => word.syllables));
  for (const own of syllables) others.delete(own);
  const longer = [...others].filter((one) => one.length > 1);
  const shares = (one: string) => Array.from(one).some((letter) => letters.has(letter));
  const like = shuffle(longer.filter(shares), rng);
  if (like.length >= count) return like.slice(0, count);
  return [
    ...like,
    ...shuffle(
      longer.filter((one) => !shares(one)),
      rng,
    ),
  ].slice(0, count);
}

/**
 * syllable_builder generator. Mechanic: order scrambled syllables into the
 * correct word. Content: LANGUAGE_SYLLABIFICATION_SKILL has one pack per locale
 * (et, en); the right one is resolved at runtime via getPackItemsForLocale.
 */
export function generateSyllableBuilder(
  level: number,
  rng: RngFunction = Math.random,
  { rested = nothingMet() }: GeneratorContext = {},
): SyllableBuilderProblem {
  const words = getPackItemsForLocale<SyllableWord>(LANGUAGE_SYLLABIFICATION_SKILL.id, getLocale());
  const [word] = restedFirst(getSyllableWordsForLevel(words, level), wordOf, rested, rng);
  if (!word) {
    throw new Error('No word found for syllable_builder game');
  }
  const written = (text: string) => (level <= CAPITALS_TO ? text : text.toLowerCase());
  const loose = shuffleApart(
    [...word.syllables, ...extraSyllables(word, words, extraAt(level), rng)],
    word.syllables.length,
    (text) => text,
    rng,
  );

  return {
    type: 'syllable_builder',
    target: written(wordOf(word)),
    emoji: word.emoji,
    syllables: word.syllables.map(written),
    shuffled: loose.map((text, i) => ({ text: written(text), id: `syl-${i}` })),
    uid: uid(rng),
  };
}

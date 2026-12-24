import { getPackItemsForLocale } from '../../curriculum';
import { LANGUAGE_SYLLABIFICATION_SKILL } from '../../curriculum/skills/language';
import { getSyllableWordsForLevel, type SyllableWord } from '../../curriculum/packs/language/types';
import { getTrackLevel } from '../../curriculum/levelLadder';
import { nothingMet, restedFirst } from '../../engine/rested';
import { uid } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type { GeneratorContext, RngFunction, SyllableBuilderProblem } from '../../types/game';

const wordOf = ({ syllables }: SyllableWord): string => syllables.join('');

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
  const locale = getLocale();
  const words = getPackItemsForLocale<SyllableWord>(LANGUAGE_SYLLABIFICATION_SKILL.id, locale);
  const { track, stageLevel } = getTrackLevel(level);
  const filtered = getSyllableWordsForLevel(words, track, stageLevel);
  const [wordObj] = restedFirst(filtered, wordOf, rested, rng);
  if (!wordObj) {
    throw new Error('No word found for syllable_builder game');
  }
  const syllables = wordObj.syllables;
  const shuffled = syllables
    .map((text, i) => ({
      text,
      id: `syl-${i}-${uid(rng)}`,
    }))
    .sort(() => rng() - 0.5);

  return {
    type: 'syllable_builder',
    target: wordOf(wordObj),
    emoji: wordObj.emoji,
    syllables,
    shuffled,
    uid: uid(rng),
  };
}

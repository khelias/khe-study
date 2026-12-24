import { getPackItemsForLocale } from '../../curriculum';
import type { VocabularyWord } from '../../curriculum/packs/language/types';
import {
  LANGUAGE_LONG_VOCABULARY_SKILL,
  LANGUAGE_VOCABULARY_SKILL,
} from '../../curriculum/skills/language';
import { COUNT_LEVEL, FALL_WORDS } from '../../engine/leafFall';
import { shuffle, uid } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type {
  FallingWord,
  GeneratorContext,
  RngFunction,
  WordCascadeProblem,
} from '../../types/game';
import { applyLetterCase } from '../letterCase';

/** How many letters the words of a level have; the round's last two words have one more. */
const LENGTHS = [3, 4, 4, 4, 5, 5, 5, 6, 6, 6, 6, 7] as const;
/** The shortest of the long words. */
const LONG = 8;

/** The letters at least a few of the words have, so that no leaf carries one hardly ever met. */
function commonLetters(words: readonly VocabularyWord[]): string {
  const met = new Map<string, number>();
  for (const { w } of words) {
    for (const letter of new Set(w)) met.set(letter, (met.get(letter) ?? 0) + 1);
  }
  return [...met]
    .filter(([, times]) => times > words.length / 40)
    .map(([letter]) => letter)
    .sort()
    .join('');
}

interface Dealing {
  level: number;
  rng: RngFunction;
  recent: readonly string[];
}

/** Five different words, those the child has not met lately first. */
function deal(
  words: readonly VocabularyWord[],
  { level, rng, recent }: Dealing,
  fits: (word: string, at: number) => boolean,
  givenIn: (word: string) => number,
): WordCascadeProblem {
  const dealt: FallingWord[] = [];
  const left = shuffle([...words], rng);
  /** 0 for a word not met lately, and the more the later it was. */
  const met = ({ w }: VocabularyWord) => {
    const at = recent.indexOf(w.toLowerCase());
    return at === -1 ? 0 : recent.length - at;
  };
  for (let i = 0; i < FALL_WORDS; i++) {
    const fitting = left.filter(({ w }) => fits(w, i));
    const chosen = (fitting.length > 0 ? fitting : left).reduce((best, one) =>
      met(one) < met(best) ? one : best,
    );
    left.splice(left.indexOf(chosen), 1);
    const places = Array.from(chosen.w, (_, at) => at);
    dealt.push({
      word: applyLetterCase(chosen.w, level),
      emoji: chosen.e,
      given: shuffle(places, rng)
        .slice(0, givenIn(chosen.w))
        .sort((a, b) => a - b),
    });
  }
  return {
    type: 'word_cascade',
    uid: uid(rng),
    level,
    seed: Math.floor(rng() * 2 ** 31),
    words: dealt,
    letters: commonLetters(words),
  };
}

/** word_cascade: catch the falling letters of short, familiar words in their order. */
export function generateWordCascade(
  level: number,
  rng: RngFunction = Math.random,
  context?: GeneratorContext,
): WordCascadeProblem {
  const length = LENGTHS[Math.min(level, LENGTHS.length) - 1]!;
  return deal(
    getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, getLocale()),
    { level, rng, recent: context?.recentWords ?? [] },
    (word, at) => word.length === length + (at > 2 ? 1 : 0),
    () => 0,
  );
}

/** word_cascade_long: words of 8 to 11 letters, fewer of which stand there already as the level rises. */
export function generateWordCascadeLong(
  level: number,
  rng: RngFunction = Math.random,
  context?: GeneratorContext,
): WordCascadeProblem {
  const locale = getLocale();
  const long = getPackItemsForLocale<VocabularyWord>(LANGUAGE_LONG_VOCABULARY_SKILL.id, locale);
  const others = getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, locale).filter(
    ({ w }) => w.length >= LONG && long.every((one) => one.w !== w),
  );
  return deal(
    [...long, ...others],
    { level, rng, recent: context?.recentWords ?? [] },
    (word) => (level <= 4 ? word.length <= LONG + 1 : word.length > LONG),
    // Where the places are not shown, none can be filled.
    (word) => (level >= COUNT_LEVEL ? 0 : Math.max(0, word.length - 4 - Math.floor(level / 2))),
  );
}

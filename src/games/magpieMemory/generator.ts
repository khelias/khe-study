import { getPackItems, getPackItemsForLocale } from '../../curriculum';
import { getTrackLevel } from '../../curriculum/levelLadder';
import type { VocabularyWord } from '../../curriculum/packs/language/types';
import { getVocabularyWordsAvailableForLevel } from '../../curriculum/packs/language/vocabulary';
import {
  getMemoryMathProgression,
  MATH_ADDITION_MEMORY_PACK,
  type MemoryMathProgressionItem,
} from '../../curriculum/packs/math/addition_memory';
import { LANGUAGE_VOCABULARY_SKILL } from '../../curriculum/skills/language';
import { BOARDS, layPairs, pairsAt, skillAt, type HiddenFace } from '../../engine/magpieMemory';
import { randomInt, shuffle, uid } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type {
  GeneratorContext,
  HiddenPairsProblem,
  MemoryMathProblem,
  PicturePairsProblem,
  RngFunction,
} from '../../types/game';
import { livingOf } from './pictures';
import { picturePairsVariant } from './variant';

type Pair = Parameters<typeof layPairs>[0][number];

const lay = (
  level: number,
  pairsOf: () => Pair[],
  rng: RngFunction,
): Omit<HiddenPairsProblem, 'type'> => ({
  boards: Array.from({ length: BOARDS }, () => layPairs(pairsOf(), rng)),
  skill: skillAt(level),
  seed: randomInt(1, 2 ** 30, rng),
  uid: uid(rng),
});

/** From here on both of a pair are sums. */
const TWO_SUMS_FROM = 17;

export function generateMemoryMath(
  level: number,
  rng: RngFunction = Math.random,
): MemoryMathProblem {
  const { track, stageLevel } = getTrackLevel(level);
  const { minAnswerSum, maxAnswerSum, minAddend } = getMemoryMathProgression(
    getPackItems<MemoryMathProgressionItem>(MATH_ADDITION_MEMORY_PACK.id),
    track,
    stageLevel,
  );
  const answers = Array.from(
    { length: maxAnswerSum - minAnswerSum + 1 },
    (_, i) => minAnswerSum + i,
  );
  const face = (kind: 'text' | 'sum', text: string): Omit<HiddenFace, 'pair'> => ({
    kind,
    text,
    name: text,
  });
  const sumTo = (answer: number, not = 0): number => {
    const one = randomInt(minAddend, answer - minAddend, rng);
    return one === not || one === answer - not ? sumTo(answer, not) : one;
  };
  // Each answer once, or two boards would fit one sum.
  const pairs = (): Pair[] =>
    shuffle([...answers], rng)
      .slice(0, pairsAt(level))
      .map((answer) => {
        const one = sumTo(answer);
        const sum = face('sum', `${one} + ${answer - one}`);
        if (level < TWO_SUMS_FROM) return [sum, face('text', String(answer))];
        const other = sumTo(answer, one);
        const makes = { answer: String(answer) };
        return [
          { ...sum, ...makes },
          { ...face('sum', `${other} + ${answer - other}`), ...makes },
        ];
      });
  return { type: 'memory_math', ...lay(level, pairs, rng) };
}

/** From here on a word goes with the same word in the other language. */
const TWO_LANGUAGES_FROM = 16;
/** These share a picture with a word of the other language that means something else. */
const NOT_THE_SAME: readonly string[] = ['KOHV', 'KODU'];

/** So many of a board's pictures at least are animals that are alive, if the level has their words. */
const ALIVE = 3;

export function generatePicturePairs(
  level: number,
  rng: RngFunction = Math.random,
  context: GeneratorContext = {},
): PicturePairsProblem {
  const words = getVocabularyWordsAvailableForLevel(
    getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, getLocale()),
    level,
  );
  const withWords = picturePairsVariant(context.variant, context.ageHint) === 'emoji_word';
  const other = getLocale() === 'et' ? 'en' : 'et';
  /** Words by a picture only they have; one picture may stand for two things. */
  const single = (some: readonly VocabularyWord[]) =>
    some.filter(
      ({ w, e }) => !NOT_THE_SAME.includes(w) && some.filter((one) => one.e === e).length < 2,
    );
  const abroad = new Map(
    single(getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, other)).map(
      ({ w, e }) => [e, w],
    ),
  );
  const twoLanguages = withWords && level >= TWO_LANGUAGES_FROM;
  const pairs = (): Pair[] => {
    if (twoLanguages) {
      const both = single(words).filter(({ w, e }) => abroad.has(e) && abroad.get(e) !== w);
      const byWord = new Map(shuffle(both, rng).map((word) => [word.e, word]));
      return [...byWord.values()].slice(0, pairsAt(level)).map(({ w, e }) => {
        const far = abroad.get(e)!;
        return [
          { kind: 'text', text: w, name: w.toLowerCase() },
          { kind: 'text', text: far, name: far.toLowerCase() },
        ];
      });
    }
    // Two words may have one picture, which would make a pair of the wrong two.
    const byPicture = new Map(shuffle([...words], rng).map((word) => [word.e, word]));
    const alive = [...byPicture.values()].filter(({ e }) => livingOf(e)).slice(0, ALIVE);
    const picks = [...new Set([...alive, ...byPicture.values()])].slice(0, pairsAt(level));
    return picks.map(({ w, e }) => {
      const name = w.toLowerCase();
      const picture = { kind: 'picture', text: e, name } as const;
      return [picture, withWords ? { kind: 'text', text: w, name } : picture];
    });
  };
  return { type: 'picture_pairs', ...lay(level, pairs, rng) };
}

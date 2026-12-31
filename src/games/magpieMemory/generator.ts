import { getPackItems, getPackItemsForLocale } from '../../curriculum';
import type { VocabularyWord } from '../../curriculum/packs/language/types';
import { getVocabularyWordsAvailableForLevel } from '../../curriculum/packs/language/vocabulary';
import {
  getMemoryMathStage,
  MATH_ADDITION_MEMORY_PACK,
  type MemoryMathStage,
} from '../../curriculum/packs/math/addition_memory';
import { LANGUAGE_VOCABULARY_SKILL } from '../../curriculum/skills/language';
import {
  BOARDS,
  layPairs,
  pairsAt,
  pairsIn,
  skillAt,
  type HiddenFace,
} from '../../engine/magpieMemory';
import { factPairKey } from '../../engine/factDrill';
import { pairsOf } from '../../engine/numberLadder';
import { leastMet, nothingMet, restedFirst } from '../../engine/rested';
import { getRandom, randomInt, shuffle, uid } from '../../engine/rng';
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

/** A sum or product as it is written, and `key` the same whichever number comes first. */
interface Way {
  text: string;
  key: string;
}
const waysOfStage = new WeakMap<MemoryMathStage, ReadonlyMap<number, readonly Way[]>>();

/** The ways to write each answer of a stage, by the answer. */
function waysAt(stage: MemoryMathStage): ReadonlyMap<number, readonly Way[]> {
  const known = waysOfStage.get(stage);
  if (known) return known;
  const ways = new Map<number, Way[]>();
  const add = (answer: number, sign: '+' | '×', a: number, b: number) => {
    const way = { text: `${a} ${sign} ${b}`, key: factPairKey(a, b) };
    ways.set(answer, [...(ways.get(answer) ?? []), way]);
  };
  const { sums, tens, times } = stage;
  if (sums) {
    const largest = sums.overTen ? 9 : sums.most;
    for (let a = 1; a <= largest; a++)
      for (let b = 1; b <= largest; b++)
        if (a + b >= sums.least && a + b <= sums.most) add(a + b, '+', a, b);
  }
  if (tens) for (const [a, b] of pairsOf('tens')) if (a + b > 20) add(a + b, '+', a, b);
  if (times) for (let a = 2; a <= 10; a++) for (let b = 2; b <= 10; b++) add(a * b, '×', a, b);
  waysOfStage.set(stage, ways);
  return ways;
}

export function generateMemoryMath(
  level: number,
  rng: RngFunction = Math.random,
  { rested = nothingMet() }: GeneratorContext = {},
): MemoryMathProblem {
  const stage = getMemoryMathStage(
    getPackItems<MemoryMathStage>(MATH_ADDITION_MEMORY_PACK.id),
    level,
  );
  const ways = waysAt(stage);
  /** Answers that two different pairs of numbers make; few, so they come first. */
  const inTwoWays = [...ways].flatMap(([answer, all]) =>
    stage.twoWays && new Set(all.map(({ key }) => key)).size > 1 ? [answer] : [],
  );
  const inOne = [...ways.keys()].filter((answer) => !inTwoWays.includes(answer));
  const face = (kind: 'text' | 'sum', text: string): Omit<HiddenFace, 'pair'> => ({
    kind,
    text,
    name: text,
  });
  // Each answer once, or two boards would fit one sum.
  const pairs = (): Pair[] => {
    const answers = [...shuffle([...inTwoWays], rng), ...shuffle([...inOne], rng)];
    return answers.slice(0, pairsAt(level)).map((answer): Pair => {
      const all = ways.get(answer)!;
      const one = getRandom(all, rng)!;
      if (!inTwoWays.includes(answer)) return [face('sum', one.text), face('text', String(answer))];
      const two = getRandom(
        all.filter(({ key }) => key !== one.key),
        rng,
      )!;
      const makes = { answer: String(answer) };
      return [
        { ...face('sum', one.text), ...makes },
        { ...face('sum', two.text), ...makes },
      ];
    });
  };
  const namesOf = (some: Pair[]) => pairsIn(some.flat());
  const next = () => {
    const board = leastMet(pairs, namesOf, rested);
    rested.note(...namesOf(board));
    return board;
  };
  return { type: 'memory_math', ...lay(level, next, rng) };
}

/** From here on a word goes with the same word in English, in Estonian only: an English-speaking child does not know Estonian. */
const TWO_LANGUAGES_FROM = 16;
/** It shares a picture with a word of the other language that means something else. */
const NOT_THE_SAME: readonly string[] = ['KOHV'];

/** So many of a board's pictures at least are animals that are alive, if the level has their words. */
const ALIVE = 3;

/** The first word of each picture. */
const byPictureOf = (words: readonly VocabularyWord[]) => {
  const first = new Map<string, VocabularyWord>();
  for (const word of words) if (!first.has(word.e)) first.set(word.e, word);
  return first;
};

export function generatePicturePairs(
  level: number,
  rng: RngFunction = Math.random,
  context: GeneratorContext = {},
): PicturePairsProblem {
  const words = getVocabularyWordsAvailableForLevel(
    getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, getLocale()),
    level,
  );
  const withWords = picturePairsVariant(context.variant, context.stage) === 'emoji_word';
  const other = getLocale() === 'et' ? 'en' : 'et';
  /** Words by a picture only they have; one picture may stand for two things. */
  const single = (some: readonly VocabularyWord[]) => {
    const times = new Map<string, number>();
    for (const { e } of some) times.set(e, (times.get(e) ?? 0) + 1);
    return some.filter(({ w, e }) => !NOT_THE_SAME.includes(w) && times.get(e) === 1);
  };
  const { rested = nothingMet() } = context;
  /** The three boards of a round have different words while there are any. */
  const next = (some: readonly VocabularyWord[]) => restedFirst(some, ({ w }) => w, rested, rng);
  const twoLanguages = withWords && level >= TWO_LANGUAGES_FROM && getLocale() === 'et';
  const abroad = new Map(
    twoLanguages
      ? single(getPackItemsForLocale<VocabularyWord>(LANGUAGE_VOCABULARY_SKILL.id, other)).map(
          ({ w, e }) => [e, w] as const,
        )
      : [],
  );
  const both = single(words).filter(({ w, e }) => abroad.has(e) && abroad.get(e) !== w);
  const pairs = (): Pair[] => {
    if (twoLanguages) {
      const byWord = byPictureOf(next(both));
      const picks = [...byWord.values()].slice(0, pairsAt(level));
      rested.note(...picks.map(({ w }) => w));
      return picks.map(({ w, e }) => {
        const far = abroad.get(e)!;
        return [
          { kind: 'text', text: w, name: w.toLowerCase() },
          { kind: 'text', text: far, name: far.toLowerCase() },
        ];
      });
    }
    // Two words may have one picture, which would make a pair of the wrong two.
    const byPicture = byPictureOf(next(words));
    const alive = [...byPicture.values()].filter(({ e }) => livingOf(e)).slice(0, ALIVE);
    const picks = [...new Set([...alive, ...byPicture.values()])].slice(0, pairsAt(level));
    rested.note(...picks.map(({ w }) => w));
    return picks.map(({ w, e }) => {
      const name = w.toLowerCase();
      const picture = { kind: 'picture', text: e, name } as const;
      return [picture, withWords ? { kind: 'text', text: w, name } : picture];
    });
  };
  return { type: 'picture_pairs', ...lay(level, pairs, rng) };
}

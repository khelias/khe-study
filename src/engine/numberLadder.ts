/**
 * Which sums, differences and products a level may ask, in the order school teaches them: up to ten,
 * to twenty, over a ten; whole tens, two digits and one, two and two; the times tables one after
 * another. A higher level leaves out what a lower one asked. Pure.
 */
import { stageAt } from '../curriculum/levelLadder';
import type { FactStats } from '../learner/types';
import { factPairKey } from './factDrill';

/** `a + b`, and so also what is left (`a`) and what is taken away (`b`) of their sum. */
export type Pair = readonly [a: number, b: number];

/** Whether adding the ones makes a ten, or taking them away breaks one. */
export const crossesTen = ([a, b]: Pair): boolean => (a % 10) + (b % 10) >= 10;
const isTens = (n: number): boolean => n % 10 === 0;

const upTo = (from: number, to: number) => (pair: Pair) =>
  pair[0] + pair[1] >= from && pair[0] + pair[1] <= to;
/** A number of two digits and one of one. */
const oneDigit = ([a, b]: Pair): boolean => Math.min(a, b) < 10 && Math.max(a, b) > 10;
const twoDigits = ([a, b]: Pair): boolean =>
  Math.min(a, b) > 10 && !isTens(a) && !isTens(b) && a + b <= 100;

const BANDS = {
  toFive: { most: 5, fits: () => true },
  toSeven: { most: 7, fits: upTo(3, 7) },
  toTen: { most: 10, fits: upTo(6, 10) },
  teens: { most: 20, fits: (pair: Pair) => pair[0] + pair[1] > 10 && !crossesTen(pair) },
  toTwenty: { most: 20, fits: upTo(11, 20) },
  overTen: { most: 20, fits: crossesTen },
  hardOverTen: { most: 20, fits: (pair: Pair) => crossesTen(pair) && Math.min(...pair) > 4 },
  tens: { most: 100, fits: ([a, b]: Pair) => isTens(a) && isTens(b) },
  ones: { most: 100, fits: (pair: Pair) => oneDigit(pair) && !crossesTen(pair) },
  onesOverTen: { most: 100, fits: (pair: Pair) => oneDigit(pair) && crossesTen(pair) },
  twoDigits: { most: 100, fits: (pair: Pair) => twoDigits(pair) && !crossesTen(pair) },
  twoDigitsOverTen: { most: 100, fits: (pair: Pair) => twoDigits(pair) && crossesTen(pair) },
};
export type SumBand = keyof typeof BANDS;

const dealt = new Map<SumBand, readonly Pair[]>();

/** Every pair of a band, each in both orders. */
export function pairsOf(band: SumBand): readonly Pair[] {
  const known = dealt.get(band);
  if (known) return known;
  const { most, fits } = BANDS[band];
  const pairs: Pair[] = [];
  for (let a = 1; a < most; a++)
    for (let b = 1; a + b <= most; b++) if (fits([a, b])) pairs.push([a, b]);
  dealt.set(band, pairs);
  return pairs;
}

/** A band from the level it starts at. */
type Ladder = readonly { fromLevel: number; band: SumBand }[];
const WITHIN_20: Ladder = [
  { fromLevel: 1, band: 'toFive' },
  { fromLevel: 2, band: 'toSeven' },
  { fromLevel: 3, band: 'toTen' },
  { fromLevel: 5, band: 'teens' },
  { fromLevel: 7, band: 'toTwenty' },
  { fromLevel: 10, band: 'overTen' },
  { fromLevel: 17, band: 'hardOverTen' },
];
const WITHIN_100: Ladder = [
  { fromLevel: 1, band: 'tens' },
  { fromLevel: 5, band: 'ones' },
  { fromLevel: 9, band: 'onesOverTen' },
  { fromLevel: 13, band: 'twoDigits' },
  { fromLevel: 17, band: 'twoDigitsOverTen' },
];

export const sumBandAt = (within: 20 | 100, level: number): SumBand =>
  stageAt(within === 20 ? WITHIN_20 : WITHIN_100, level)?.band ?? 'toFive';

type TimesPack = 5 | 10;
const TABLES: Record<TimesPack, readonly (readonly [from: number, tables: readonly number[]])[]> = {
  5: [
    [1, [2]],
    [5, [5]],
    [9, [3, 4]],
  ],
  10: [
    [1, [2, 10]],
    [5, [5]],
    [9, [3, 4]],
    [13, [6, 9]],
    [17, [7, 8]],
  ],
};

/** The tables a level has opened, the newest last. */
export const tablesAt = (pack: TimesPack, level: number): (readonly number[])[] =>
  TABLES[pack].filter(([from]) => from <= level).map(([, tables]) => tables);

/** A fact is known after some right answers and hardly a wrong one. */
const isKnown = (stats: FactStats | undefined): boolean =>
  stats !== undefined && stats.correct >= 3 && stats.correct >= stats.attempts * 0.8;

/**
 * The products a level may ask: those of its newest tables, and of the earlier ones what the child
 * does not know yet, whatever level it came in at. Each once, the smaller factor first.
 */
export function factsAt(
  pack: TimesPack,
  level: number,
  factsKnown: Readonly<Record<string, FactStats>> = {},
): Pair[] {
  const opened = tablesAt(pack, level);
  const newest = opened[opened.length - 1] ?? [];
  const facts = new Map<string, Pair>();
  for (const tables of opened)
    for (const table of tables)
      for (let other = 2; other <= 10; other++) {
        const key = factPairKey(table, other);
        if (tables !== newest && isKnown(factsKnown[key])) continue;
        facts.set(key, table < other ? [table, other] : [other, table]);
      }
  return [...facts.values()];
}

/** The ways to write a number as a product of two to ten, in both orders. */
export const productsOf = (n: number): Pair[] =>
  Array.from({ length: 9 }, (_, i) => i + 2)
    .filter((a) => n % a === 0 && n / a >= 2 && n / a <= 10)
    .map((a) => [a, n / a]);

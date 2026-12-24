/**
 * Kiirem kui harakas: two heaps of nuts, and a magpie that flies for the bigger one. What the child
 * leaves is the magpie's. Pure; the pack's stages say how big the heaps are.
 */
import type { RngFunction } from '../types/game';
import { leastMet, nothingMet, type Rested } from './rested';
import { getRandom, randomInt } from './rng';

export type Grab = 'left' | 'right' | 'equal';

/** What a heap says when it is not for counting; `null` when the nuts speak for themselves. */
export interface NutPair {
  left: number;
  right: number;
  faces: [string | null, string | null];
  /** Seconds the magpie takes, against a pair of one-digit numbers. */
  long: number;
}

export interface PairStage {
  maxValue: number;
  minDifference: number;
  equalChance: number;
  showNumbers: boolean;
}

export const PAIRS = 8;
/** A wrong or late pair is replaced from these, and past them the round's pairs come again. */
const SPARE_PAIRS = 6;

const SUMS_FROM = 10;
/** Then differences too, both within a hundred, and products. */
const LESS_FROM = 14;
const HUNDRED_FROM = 16;
const TIMES_FROM = 18;
const sumsWithin = (level: number): number => (level < HUNDRED_FROM ? 20 : 100);
/** From here on two values lie near each other more often than not. */
const CLOSE_FROM = 6;
const CLOSE_GAP = 5;

const LONGER = { number: 4 / 3, sum: 5 / 3, large: 8 / 3 };
const FLIGHT = { first: 5, least: 2.6, most: 9, quicker: 0.91, slower: 1.2 };

function dealValues(
  level: number,
  stage: PairStage,
  [min, max]: readonly [number, number],
  rng: RngFunction,
): [number, number] {
  const left = randomInt(min, max, rng);
  if (rng() < stage.equalChance) return [left, left];
  const gap = level >= CLOSE_FROM && rng() < 0.7 ? CLOSE_GAP : max;
  const others = Array.from({ length: max - min + 1 }, (_, i) => min + i).filter((n) => {
    const apart = Math.abs(n - left);
    return apart >= stage.minDifference && apart <= gap;
  });
  return [left, getRandom(others, rng) ?? left];
}

/** The ways to write a number as a product of two to ten. */
const productsOf = (n: number): string[] =>
  Array.from({ length: 9 }, (_, i) => i + 2)
    .filter((a) => n % a === 0 && n / a >= 2 && n / a <= 10)
    .map((a) => `${a} × ${n / a}`);

/** A number as something to work out. */
function taskOf(n: number, level: number, rng: RngFunction): string {
  const products = level >= TIMES_FROM ? productsOf(n) : [];
  if (products.length > 0) return getRandom(products, rng)!;
  const within = sumsWithin(level);
  if (level >= LESS_FROM && n < within && rng() < 0.5) {
    const from = randomInt(n + 1, Math.min(within, n + (within > 20 ? 40 : 10)), rng);
    return `${from} − ${from - n}`;
  }
  const a =
    within > 20
      ? randomInt(1, n - 1, rng)
      : randomInt(Math.max(1, n - 10), Math.min(10, n - 1), rng);
  return `${a} + ${n - a}`;
}

function dealPair(level: number, stage: PairStage, sums: boolean, rng: RngFunction): NutPair {
  // A heap of one nut is no sum.
  const range = sums ? ([2, sumsWithin(level)] as const) : ([1, stage.maxValue] as const);
  let [left, right] = dealValues(level, stage, range, rng);
  // Numbers in no times table would leave the products out.
  while (sums && level >= TIMES_FROM && productsOf(left).length === 0)
    [left, right] = dealValues(level, stage, range, rng);
  const face = (n: number, sum: boolean) =>
    sum ? taskOf(n, level, rng) : stage.showNumbers ? String(n) : null;
  return {
    left,
    right,
    // One heap at least is a sum, the other every second time.
    faces: [face(left, sums), face(right, sums && rng() < 0.5)],
    long: sums
      ? level >= HUNDRED_FROM
        ? LONGER.large
        : LONGER.sum
      : Math.max(left, right) >= 10
        ? LONGER.number
        : 1,
  };
}

/** What the learner's memory calls a pair, whichever side each heap lies on. */
export const pairName = ({ left, right, faces }: NutPair): string =>
  [faces[0] ?? `${left}`, faces[1] ?? `${right}`].sort().join(' | ');

export function dealPairs(
  level: number,
  stage: PairStage,
  rng: RngFunction,
  rested: Rested = nothingMet(),
): NutPair[] {
  // By its heaps too, so that a sum does not bring the same two at once.
  const namesOf = (pair: NutPair) => [pairName(pair), `${pair.left}, ${pair.right}`];
  const pairs: NutPair[] = [];
  while (pairs.length < PAIRS + SPARE_PAIRS) {
    const sums = level >= SUMS_FROM && pairs.length % 3 === 2;
    const deal = () => dealPair(level, stage, sums, rng);
    // Equal heaps are few, so by the memory alone they would soon stay away: how often they come is dealt first.
    const equal = answerOf(deal()) === 'equal';
    const alike = () => {
      let one = deal();
      while ((answerOf(one) === 'equal') !== equal) one = deal();
      return one;
    };
    const pair = leastMet(alike, namesOf, rested);
    rested.note(...namesOf(pair));
    pairs.push(pair);
  }
  return pairs;
}

/** The pair of a turn, counted from 0 with the wrong and late ones. */
export const pairOf = (pairs: readonly NutPair[], turn: number): NutPair | undefined =>
  pairs[turn % pairs.length];

export const answerOf = ({ left, right }: Pick<NutPair, 'left' | 'right'>): Grab =>
  left === right ? 'equal' : left > right ? 'left' : 'right';

export type Side = 'left' | 'right';
export const SIDES: Side[] = ['left', 'right'];

export interface Shared {
  /** The child's heaps; the magpie has the rest. */
  mine: Side[];
  child: number;
  magpie: number;
}

/** A right grab takes the bigger heap, or both of two equal ones; a late one leaves it to the magpie. */
export function shareOut(pair: NutPair, grab: Grab | 'late'): Shared {
  const answer = answerOf(pair);
  let mine: Side[];
  if (answer === 'equal') mine = grab === 'equal' ? SIDES : grab === 'late' ? [] : [grab];
  // Nobody grabbed a heap, or it was called equal: the magpie takes the bigger one.
  else if (grab === 'late' || grab === 'equal') mine = SIDES.filter((side) => side !== answer);
  else mine = [grab];
  const nuts = (sides: Side[]) => sides.reduce((sum, side) => sum + pair[side], 0);
  const left = SIDES.filter((side) => !mine.includes(side));
  return { mine, child: nuts(mine), magpie: nuts(left) };
}

/** How long the magpie flies, in seconds, for a pair of one-digit numbers. */
export const firstFlight = FLIGHT.first;

/** A right grab makes the magpie quicker; a wrong or a late one gives the child more time. */
export const nextFlight = (seconds: number, right: boolean): number =>
  right
    ? Math.max(FLIGHT.least, seconds * FLIGHT.quicker)
    : Math.min(FLIGHT.most, seconds * FLIGHT.slower);

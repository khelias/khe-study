/**
 * Kiirem kui harakas: two heaps of nuts, and a magpie that flies for the bigger one. What the child
 * leaves is the magpie's. Pure; the pack's stages say how big the heaps are.
 */
import type { NutTask } from '../curriculum/packs/math/compare_numbers';
import type { RngFunction } from '../types/game';
import { productsOf } from './numberLadder';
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
  tasks?: readonly NutTask[];
}

export const PAIRS = 8;
/** A wrong or late pair is replaced from these, and past them the round's pairs come again. */
const SPARE_PAIRS = 6;

/** From here on two values lie near each other more often than not. */
const CLOSE_FROM = 6;
const CLOSE_GAP = 5;

const LONGER = { number: 4 / 3, long: 5 / 3, sum: 5 / 3, large: 8 / 3 };
const FLIGHT = { first: 5, least: 2.6, most: 9, quicker: 0.91, slower: 1.2 };

/** From here on every second pair has something to work out, before it every third. */
const TASKS_OFTEN_FROM = 17;
/** And from here on both of its heaps do. */
const BOTH_FROM = 19;

/** Numbers easily taken for `n`: one digit apart, or with two digits turned round. */
function lookAlikes(n: number): number[] {
  const digits = [...String(n)];
  const turned = digits.slice(1).map((digit, i) => {
    const other = [...digits];
    [other[i], other[i + 1]] = [digit, digits[i]!];
    return Number(other.join(''));
  });
  const steps = digits.map((_, i) => 10 ** i);
  return [...turned, ...steps.flatMap((step) => [n - step, n + step])];
}

function dealValues(level: number, stage: PairStage, rng: RngFunction): [number, number] {
  const { maxValue: most, minDifference } = stage;
  // A stage of large numbers has as many digits in each.
  const large = most > 20;
  const least = large ? Math.max(11, most / 10) : 1;
  const top = most >= 1000 ? most - 1 : most;
  const left = randomInt(least, top, rng);
  if (rng() < stage.equalChance) return [left, left];
  if (large && rng() < 0.7) {
    const alike = lookAlikes(left).filter((n) => n >= least && n <= top && n !== left);
    return [left, getRandom(alike, rng) ?? least];
  }
  return [
    left,
    nearTo(left, [least, top], large ? most : gapAt(level, most, rng), minDifference, rng),
  ];
}

const gapAt = (level: number, most: number, rng: RngFunction): number =>
  level >= CLOSE_FROM && rng() < 0.7 ? CLOSE_GAP : most;

function nearTo(
  n: number,
  [least, most]: readonly [number, number],
  gap: number,
  apart: number,
  rng: RngFunction,
): number {
  for (;;) {
    const other = randomInt(Math.max(least, n - gap), Math.min(most, n + gap), rng);
    if (Math.abs(other - n) >= apart) return other;
  }
}

const PARTS = ['½', '⅓', '¼', '⅕'];
/** The largest a part may be a part of. */
const WHOLE = 60;
const partsOf = (n: number): string[] =>
  PARTS.map((part, i) => [part, n * (i + 2)] as const)
    .filter(([, whole]) => whole <= WHOLE)
    .map(([part, whole]) => `${part} ${whole}`);

/** What a heap of a task may hold. */
const TASK_RANGE: Record<NutTask, readonly [number, number]> = {
  sum20: [6, 20],
  sum100: [21, 100],
  less100: [6, 79],
  times: [4, 100],
  part: [2, 20],
};

/** A number as something to work out, or null when it cannot be made that way. */
function taskOf(n: number, task: NutTask, rng: RngFunction): string | null {
  switch (task) {
    case 'times':
      return getRandom(productsOf(n), rng)?.join(' × ') ?? null;
    case 'part':
      return getRandom(partsOf(n), rng);
    case 'less100': {
      const from = randomInt(Math.max(21, n + 2), 100, rng);
      return `${from} − ${from - n}`;
    }
    default: {
      const a =
        task === 'sum20'
          ? randomInt(Math.max(1, n - 10), Math.min(10, n - 1), rng)
          : randomInt(11, n - 2, rng);
      return `${a} + ${n - a}`;
    }
  }
}

/** One heap to work out beside a number or, now and then, another to work out. */
function dealTaskPair(
  level: number,
  tasks: readonly NutTask[],
  equalChance: number,
  rng: RngFunction,
): NutPair {
  for (;;) {
    const task = getRandom(tasks, rng)!;
    const [least, most] = TASK_RANGE[task];
    const left = randomInt(least, most, rng);
    const right =
      rng() < equalChance ? left : nearTo(left, [least, most], gapAt(level, most, rng), 1, rng);
    const face = taskOf(left, task, rng);
    const both = level >= BOTH_FROM || rng() < 0.5;
    const other = both ? taskOf(right, task, rng) : String(right);
    // Numbers in no times table, and two heaps that say the same.
    if (face === null || other === null || face === other) continue;
    const pair = { left, right, faces: [face, other] as NutPair['faces'] };
    // The one to work out lies on either side.
    if (rng() < 0.5) [pair.left, pair.right, pair.faces] = [right, left, [other, face]];
    return { ...pair, long: task === 'sum20' ? LONGER.sum : LONGER.large };
  }
}

function dealPair(level: number, stage: PairStage, worked: boolean, rng: RngFunction): NutPair {
  if (worked && stage.tasks) return dealTaskPair(level, stage.tasks, stage.equalChance, rng);
  const [left, right] = dealValues(level, stage, rng);
  const face = (n: number) => (stage.showNumbers ? String(n) : null);
  const most = Math.max(left, right);
  return {
    left,
    right,
    faces: [face(left), face(right)],
    long: most >= 1000 ? LONGER.long : most >= 10 ? LONGER.number : 1,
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
  // By its heaps too, so that a task does not bring the same two at once.
  const namesOf = (pair: NutPair) => [pairName(pair), `${pair.left}, ${pair.right}`];
  const pairs: NutPair[] = [];
  while (pairs.length < PAIRS + SPARE_PAIRS) {
    const every = level >= TASKS_OFTEN_FROM ? 2 : 3;
    const worked = pairs.length % every === every - 1;
    const deal = () => dealPair(level, stage, worked, rng);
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

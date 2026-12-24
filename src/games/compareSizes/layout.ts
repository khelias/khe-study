/** Where the stumps, the nuts and the two racers are on a screen; `unit` is its pixels to a unit. */
import { fitClearing, STUMP, type Point } from '../../components/oak/layout';
import { isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import type { NutPair } from '../../engine/magpieRace';
import { clamp } from '../../utils/clamp';

/** The prompt's strip under the bar, and the strip of the button at the foot. */
const PROMPT = 58;
export const BUTTON = 52;
const FOOT = 14;

/** Pieces are larger here than under the oak. */
export const SIZE = { stump: 1.04, squirrel: 1.45, magpie: 0.97, nut: 34, heap: 1.5 };

export interface RaceLayout {
  unit: number;
  clearing: { left: number; top: number; scale: number };
  stumps: { left: Point; right: Point };
  squirrel: Point;
  /** Where the magpie hovers. */
  home: Point;
  /** The hoards as they are counted: the middle of each, their ground and a nut's width. */
  hoards: { left: number; right: number; floor: number; nut: number };
}

export function layRace(screen: { width: number; height: number }, safe: Room): RaceLayout {
  const { width, height } = safe;
  const tall = height > width;
  const low = isLow(safe);
  const prompt = PROMPT + promptExtra(safe);
  const unit = clamp(
    tall ? Math.min(width / 390, (height - prompt) / 560) : Math.min(width / 760, height / 480),
    0.6,
    1.9,
  );
  const middle = safe.left + width / 2;
  const reach = tall ? width * 0.24 : 165 * unit;
  const bottom = safe.top + height - BUTTON - FOOT;
  // The squirrel stands over the button, and the stumps where it still sees over them.
  const squirrel = { x: middle, y: bottom - (low ? 4 : tall ? 26 * unit : 18) };
  const y = squirrel.y - (tall ? 132 : low ? 36 : 56) * unit;
  return {
    unit,
    clearing: fitClearing(screen, { x: middle, y: y - 30 * unit }, unit * 0.5),
    stumps: { left: { x: middle - reach, y }, right: { x: middle + reach, y } },
    squirrel,
    home: { x: middle, y: Math.max(safe.top + prompt + 80 * unit, y - (tall ? 270 : 250) * unit) },
    hoards: {
      left: middle - 100 * unit,
      right: middle + 100 * unit,
      floor: bottom + 6,
      nut: Math.min(30 * unit, (height - prompt - BUTTON - FOOT) * 0.062),
    },
  };
}

/** Where a heap lies, on the stump's sawn face. */
export const faceOf = ({ x, y }: Point, unit: number): Point => ({
  x,
  y: y - (STUMP.top + 4) * SIZE.stump * unit,
});

/** Nuts that lie one by one, so that a child can count them or see it at a glance. */
const COUNTED = 12;
/** With larger numbers or something to work out both heaps are only a picture of one, of the same size. */
const MANY = 9;

export const nutsShown = (pair: NutPair, side: 'left' | 'right'): number =>
  Math.max(pair.left, pair.right) > COUNTED || pair.faces.some((face) => /\D/.test(face ?? ''))
    ? MANY
    : pair[side];

/** The nuts of a heap from the ground up, a little out of line, in units from the heap's foot. */
export function pileNuts(count: number): Point[] {
  const wide = count > 6 ? 4 : 3;
  const nuts: Point[] = [];
  for (let row = 0; nuts.length < count; row++) {
    const inRow = Math.min(count - nuts.length, Math.max(1, wide - row + (row > 2 ? 1 : 0)));
    for (let i = 0; i < inRow; i++) {
      nuts.push({
        x: (i - (inRow - 1) / 2) * SIZE.nut * 0.86 + ((row * 5 + i * 3) % 5) - 2,
        y: -row * SIZE.nut * 0.74,
      });
    }
  }
  return nuts;
}

/** The way of the magpie from its place: shares of the flight, of the way across and of the way down. */
const WAY = [
  { at: 0, across: 0, down: 0, sway: 0, rise: 0 },
  { at: 0.2, across: 0, down: 0, sway: -24, rise: -10 },
  { at: 0.42, across: 0, down: 0, sway: 22, rise: 4 },
  { at: 0.62, across: 0, down: 0.06, sway: -14, rise: 0 },
  // Only now does it show which heap it is after.
  { at: 0.78, across: 0.3, down: 0.25, sway: 0, rise: 0 },
  { at: 1, across: 1, down: 1, sway: 0, rise: 0 },
];

/**
 * Where the magpie is at a share of its flight to `goal`: a heap, or `null` for between the two. It
 * turns to the left one only as it sets off there, or its beak would give the answer away. `still`
 * leaves out the swaying before that, for less motion.
 */
export function magpieAt(
  { home, stumps, unit }: RaceLayout,
  goal: 'left' | 'right' | null,
  part: number,
  still: boolean,
): Point & { turned: boolean } {
  const p = clamp(part, 0, 1);
  const next = Math.max(
    1,
    WAY.findIndex(({ at }) => at >= p),
  );
  const [from, to] = [WAY[next - 1]!, WAY[next]!];
  const share = (p - from.at) / (to.at - from.at);
  const on = (key: 'across' | 'down' | 'sway' | 'rise') =>
    from[key] + (to[key] - from[key]) * share;
  const swings = still ? 0 : unit;
  const end = goal ? stumps[goal] : { x: home.x, y: stumps.left.y };
  return {
    x: home.x + (end.x - home.x) * on('across') + on('sway') * swings,
    y: home.y + (end.y - 96 * unit - home.y) * on('down') + on('rise') * swings,
    turned: goal === 'left' && on('across') > 0,
  };
}

/** Nuts of a counted hoard: three beside each other, so many rows at most. */
const HOARD = { wide: 3, rows: 10 };
/** How many nuts one shown nut stands for, so that the bigger hoard fits. */
export const nutsToOne = (most: number): number =>
  Math.max(1, Math.ceil(most / (HOARD.wide * HOARD.rows)));

export const hoardNut = ({ hoards }: RaceLayout, side: 'left' | 'right', i: number): Point => ({
  x: hoards[side] + ((i % HOARD.wide) - (HOARD.wide - 1) / 2) * hoards.nut,
  y: hoards.floor - Math.floor(i / HOARD.wide) * hoards.nut * 0.86,
});

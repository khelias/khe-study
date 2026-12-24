/** Where the rows of stones, the sum and the race's line lie on a screen. In the screen's pixels. */
import { isLarge, isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import { clamp } from '../../utils/clamp';

/** The prompt under the bar, and the line of the race with whoever runs on it. */
const PROMPT = 62;
const LINE = 62;
/** A stone's picture is as wide as this in its own units, and stands so far from the next one. */
const STONE = 61;
const APART = 1.12;
/** On a low screen the sum stands beside the stones. */
const BESIDE = 250;

export interface RaceLayout {
  /** The race as a line: from the start to the finish. */
  line: { y: number; from: number; to: number; size: number };
  /** The rows of stones lie in this part, one over the other. */
  field: { left: number; top: number; width: number; height: number };
  /** Between two rows, and between two stones of one. */
  row: number;
  column: number;
  /** Pixels to a unit of a stone. */
  size: number;
  /** The middle of the stones, where the rival runs, and where the squirrel's row lies. */
  middle: number;
  rival: number;
  foot: number;
  /** The middle of the sum, and how much room it has. */
  sum: { x: number; y: number; width: number };
}

export function layRace(safe: Room): RaceLayout {
  const low = isLow(safe);
  const right = safe.left + safe.width;
  const bottom = safe.top + safe.height;
  const under = safe.top + PROMPT + promptExtra(safe);
  const big = isLarge(safe) ? 1.5 : 1.25;
  const half = Math.min(safe.width / 2 - 34, 360);
  const line = low
    ? { y: safe.top + 46, from: right - safe.width * 0.4, to: right - 96, size: 1 }
    : {
        y: under + 40 * big,
        from: safe.left + safe.width / 2 - half,
        to: safe.left + safe.width / 2 + half,
        size: big,
      };
  const top = low ? safe.top + 60 : under + LINE * big;
  const height = bottom - top;
  const left = low ? safe.left + BESIDE : safe.left;
  const room = right - left;
  // The rival has a lane as wide as a stone, on the left of the three.
  const column = clamp(Math.min(room / 4.15, height / (low ? 2.3 : 3.5)), 64, 158);
  const lanes = column * 4;
  const start = left + (room - lanes) / 2;
  const row = column * (low ? 0.98 : 1.06);
  return {
    line,
    field: { left: 0, top, width: right, height },
    row,
    column,
    size: column / (STONE * APART),
    middle: start + column * 2.5,
    rival: start + column * 0.5,
    foot: bottom - column * (low ? 0.42 : 0.62),
    sum: low
      ? { x: safe.left + BESIDE / 2 + 8, y: top + height * 0.5, width: BESIDE - 20 }
      : {
          x: start + column * 2.5,
          y: bottom - column * 0.62 - row * 2 + column * 0.12,
          width: column * 3,
        },
  };
}

/** Where a column's middle is, from the left one on. */
export const columnAt = ({ middle, column }: RaceLayout, at: number): number =>
  middle + (at - 1) * column;

/** How far along its line somebody is. */
export const lineAt = ({ line }: RaceLayout, share: number): number =>
  line.from + (line.to - line.from) * clamp(share, 0, 1);

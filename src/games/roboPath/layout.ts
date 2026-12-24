/** Where the board, the cards and the keys lie: over each other, or the board beside the rest on a wide screen. */
import { isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import type { Cell, RoboTask } from '../../types/game';
import { clamp } from '../../utils/clamp';

/** A slab with its gap, in units, as seen from the camera of `art/robo.py`. */
export const SLAB = { width: 64, height: 49 };
/** What stands over the board's first row, and the slabs' thickness under its last. */
const OVER = 52;
const UNDER = 14;
const PROMPT = 66;
export const CARD = { width: 48, height: 44, gap: 5 };
/** The tip button's corner, which the cards keep out of on a low screen. */
const TIP = 60;
const KEY = { most: 72, least: 50, gap: 8 };

export interface RoboLayout {
  size: number;
  /** The board's upper left corner. */
  board: { left: number; top: number };
  /** The cards over the keys. */
  hand: { left: number; top: number; width: number; key: number };
}

/** On a wide screen the cards and the keys stand on the right. */
const handWidth = (safe: Room): number => clamp(safe.width * 0.4, 270, 400);
const isWide = (safe: Room): boolean => safe.width > safe.height;
const rowsOf = (cards: number, width: number): number =>
  Math.max(1, Math.ceil(cards / Math.floor((width + CARD.gap) / (CARD.width + CARD.gap))));

export function layRobo(safe: Room, { width, height, slots }: RoboTask): RoboLayout {
  const wide = isWide(safe);
  const low = isLow(safe);
  const bottom = safe.top + safe.height - 8;
  const handWide = wide ? handWidth(safe) : Math.min(safe.width - 24, 460);
  const cards = rowsOf(slots, handWide) * (CARD.height + CARD.gap) + 10;
  const prompt = PROMPT + promptExtra(safe);
  const top = safe.top + prompt;
  // The keys give way before the board gets small.
  const spare = wide ? bottom - safe.top - (low ? 0 : prompt) : safe.height * 0.42;
  const key = clamp((spare - cards) / 2 - KEY.gap, KEY.least, KEY.most);
  const handHigh = cards + 2 * (key + KEY.gap);
  const right = safe.left + safe.width;
  const middle = (top + bottom) / 2;
  const handTop = wide && !low ? middle - handHigh / 2 : bottom - handHigh;
  const beside = low ? (handTop < safe.top + TIP ? TIP + 4 : 8) : 24;
  const hand = {
    left: wide ? right - handWide - beside : safe.left + (safe.width - handWide) / 2,
    top: handTop,
    width: handWide,
    key,
  };
  const room = {
    left: safe.left + 10,
    right: (wide ? hand.left : right) - 10,
    top,
    bottom: wide ? bottom : hand.top - 8,
  };
  const size = Math.min(
    (room.right - room.left) / (width * SLAB.width),
    (room.bottom - room.top) / (height * SLAB.height + OVER + UNDER),
    2.4,
  );
  const high = (height * SLAB.height + OVER + UNDER) * size;
  return {
    size,
    board: {
      left: (room.left + room.right - width * SLAB.width * size) / 2,
      top: room.top + (room.bottom - room.top - high) / 2 + OVER * size,
    },
    hand,
  };
}

/** On a low screen the prompt ends before the cards: how far from the right edge. */
export const promptEnd = (safe: Room, task: RoboTask): number | undefined =>
  isLow(safe) ? safe.left + safe.width - layRobo(safe, task).hand.left + 8 : undefined;

/** The middle of a cell on the board, in units. */
export const middleOf = ({ x, y }: Cell) => ({
  x: (x + 0.5) * SLAB.width,
  y: (y + 0.5) * SLAB.height,
});

export const cornerOf = ({ board, size }: RoboLayout) => ({
  transform: `translate(${board.left}px, ${board.top}px) scale(${size})`,
});

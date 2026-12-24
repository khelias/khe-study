/**
 * Where the banks, the bridge, its sign and what the child picks from lie on a screen, how the bridge
 * bends and where who crosses it walks. In the screen's pixels.
 */
import type { CSSProperties } from 'react';
import type { Point } from '../../components/oak/layout';
import { isLow } from '../../components/world/fit';
import { BACKGROUND } from '../../components/world/pictures';
import type { Room } from '../../components/world/WorldFrame';
import { sumOf, type BridgeTask, type Piece } from '../../engine/bridge';
import { clamp } from '../../utils/clamp';

/** Where the water begins in the lake's picture. */
const WATERLINE = 0.63;
/** Widths, and how far left and up of its corner a bank's picture is put, all in its units. */
const BANK = {
  left: { width: 142.9, x: -60, y: -16.8 },
  right: { width: 153.1, x: 62.3, y: -25.3 },
};
/** From the near shore's point up to its edge and down to its foot. */
const SHORE = { edge: 63, foot: 163, width: 1700 };
/** From the sign's point to its foot; its board is over that point. */
const SIGN = { foot: 66, height: 139, width: 161 };
/** An animal's height, its label included, and with a cart behind it its width too. */
export const ANIMAL = { height: 84, width: 84, carted: 205 };
/** A cart from its animal, and both smaller than an animal alone. */
export const CART = { x: -92, size: 0.62, up: 42 };
/** The trough: its width, from its point to its feet, and its size against an animal's. */
const TROUGH = { width: 529, foot: 56, size: 0.85 };
const BUTTON = { width: 104, height: 52 };
const FOOT = 12;

export interface Cell extends Point {
  /** How high its place is, and how wide the thing in it. */
  d: number;
  width: number;
  /** The size of a log's name, so that a row of them stays on the screen. */
  font?: number;
}

export interface BridgeLayout {
  lake: { left: number; top: number; width: number };
  banks: Record<'left' | 'right', Point & { size: number }>;
  shore: Point & { size: number; edge: number };
  deck: { left: number; right: number; y: number; thick: number };
  sign: Point & { size: number };
  /** An animal's size on the bridge. */
  animal: number;
  squirrel: Point & { size: number };
  /** It stands on the bridge, and who drinks from it at its left end. */
  trough: Point & { size: number; guest: number };
  /** Where a traveller waits, where it stands when it is over, and where it is out of sight. */
  way: { from: number; over: number; out: number };
  /** What the child picks from lies here. */
  pile: Room;
}

export function layBridge(screen: { width: number; height: number }, safe: Room): BridgeLayout {
  const { width: W, height: H } = screen;
  const low = isLow(safe);
  const tall = safe.height > safe.width;
  const at = (share: number) => safe.top + safe.height * share;
  const y = Math.round(at(low ? 0.45 : tall ? 0.35 : 0.41));
  const edge = Math.round(at(low || tall ? 0.61 : 0.66));
  const thick = clamp(H * 0.036, 18, 34);

  const water = y + (low ? 30 : 58);
  const height = Math.max(
    water / WATERLINE,
    (edge + 60 - water) / (1 - WATERLINE),
    (W * BACKGROUND.height) / BACKGROUND.width,
  );
  const lake = (height * BACKGROUND.width) / BACKGROUND.height;

  const middle = safe.left + safe.width / 2;
  const half = tall ? safe.width * 0.33 : Math.min(safe.width * 0.36, 430);
  const deck = { left: middle - half, right: middle + half, y, thick };
  const side = Math.max(deck.left, W - deck.right);
  const wide = Math.max(side * 1.3, tall ? 170 : 300);
  const bank = (which: 'left' | 'right') => {
    const { width, x, y: up } = BANK[which];
    const size = wide / width;
    return { x: deck[which] + x * size, y: y + up * size, size };
  };

  const animal = (tall ? clamp(safe.width * 0.25, 70, 150) : low ? 74 : 128) / ANIMAL.height;
  const trough = Math.min((half * 1.56) / TROUGH.width, animal * TROUGH.size);
  const near = Math.max((H - edge) / (SHORE.foot + SHORE.edge), W / SHORE.width, 0.62);
  const free = edge + 22 - y - thick - 60;
  const board = low
    ? 0.72
    : clamp(free / SIGN.height, 0.62, Math.min(1.35, (half * 1.3) / SIGN.width));
  const sign = {
    x: low ? safe.left + 72 : middle,
    y: (low ? H - 8 : edge + 22) - SIGN.foot * board,
    size: board,
  };

  const from = low ? 150 : 0;
  const top = edge + (low ? 2 : 18);
  return {
    lake: { left: (W - lake) / 2, top: water - height * WATERLINE, width: lake },
    banks: { left: bank('left'), right: bank('right') },
    shore: { x: W / 2, y: edge + SHORE.edge * near, size: near, edge },
    deck,
    sign,
    animal,
    squirrel: {
      x: Math.min(deck.right + side * 0.6, W - 34 * animal),
      y: y + 6,
      size: animal * 1.05,
    },
    trough: {
      x: middle,
      y: y + thick * 0.3 - TROUGH.foot * trough,
      size: trough,
      guest: middle - (TROUGH.width / 2) * trough - 14 * animal,
    },
    way: {
      from: Math.max(deck.left * 0.5, 40 * animal),
      over: deck.right + 10 * animal,
      out: W + 95 * animal,
    },
    pile: {
      left: safe.left + from,
      top,
      width: safe.width - from,
      height: safe.top + safe.height - (low ? 2 : FOOT) - top,
    },
  };
}

/** Cells for `count` things in one row or two, and with `button` a place for it after the last. */
export function layPile({ width, height, left, top }: Room, count: number, button: boolean) {
  const inRow = width > height * 2.2 ? count : Math.ceil((count + (button ? 1 : 0)) / 2);
  const rows = inRow === count ? 1 : 2;
  const gap = 8;
  const d = Math.min(
    (width - 12 - (rows === 1 && button ? BUTTON.width + gap : 0)) / inRow - gap,
    height / rows - gap,
    142,
  );
  const cells: Cell[] = [];
  let go = { left: 0, top: 0, ...BUTTON };
  for (let row = 0; row < rows; row++) {
    const here = Math.min(inRow, count - row * inRow);
    const last = button && row === rows - 1;
    const wide = here * (d + gap) - gap + (last ? BUTTON.width + gap : 0);
    const x0 = left + (width - wide) / 2;
    const y = top + (height - rows * (d + gap) + gap) / 2 + row * (d + gap) + d / 2;
    for (let i = 0; i < here; i++) cells.push({ x: x0 + i * (d + gap) + d / 2, y, d, width: d });
    if (last) go = { ...go, left: x0 + here * (d + gap), top: y - BUTTON.height / 2 };
  }
  return { cells, go };
}

/** The room of a log with its name under it, at most and at least, and the least a log is seen as. */
const LOG = { most: 92, least: 28, gap: 8, twig: 22, name: 58 };
/** The names under the logs, from the largest writing to the least, and a letter's width in it. */
const NAMES = { sizes: [26, 23, 20, 17, 15], laid: 16, letter: 0.57, round: 18 };
const nameWidth = (text: string, font: number): number =>
  text.length * font * NAMES.letter + NAMES.round;

/**
 * The logs on the shore as long as they would lie on the bridge, the longest first, in as few rows as
 * hold them. One marked in much too large a unit is only a little longer than the river is wide.
 */
export function layLogPile(
  { deck, pile }: BridgeLayout,
  { goal, pieces }: { goal: number; pieces: readonly Piece[] },
  textOf: (piece: Piece) => string,
): Cell[] {
  const span = deck.right - deck.left;
  const most = Math.min(span * 1.12, pile.width - 24);
  const laid = (font: number) => {
    const logs = pieces.map((piece, i) => {
      const width = clamp((piece.size / goal) * span, LOG.twig, most);
      const name = nameWidth(textOf(piece), font);
      return { i, width, room: Math.max(width, name, LOG.name) + LOG.gap };
    });
    const rows: { logs: typeof logs; wide: number }[] = [];
    for (const log of [...logs].sort((a, b) => b.width - a.width)) {
      const row = rows.find(({ wide }) => wide + log.room <= pile.width - 10);
      if (row) {
        row.logs.push(log);
        row.wide += log.room;
      } else rows.push({ logs: [log], wide: log.room });
    }
    return { font, rows, d: clamp(pile.height / rows.length, LOG.least, LOG.most) };
  };
  // The largest names that leave the logs their height.
  const all = NAMES.sizes.map(laid);
  const { font, rows, d } = all.find((one) => one.font <= one.d * 0.3) ?? all[all.length - 1]!;
  const top = pile.top + (pile.height - d * rows.length) / 2 + d / 2;
  const cells: Cell[] = [];
  rows.forEach(({ logs: some, wide }, row) => {
    let x = pile.left + (pile.width - wide) / 2;
    for (const { i, width, room } of some) {
      cells[i] = { x: x + room / 2, y: top + row * d, d: d - 4, width, font };
      x += room;
    }
  });
  return cells;
}

/** How low the bridge hangs in its middle: a thickness and a half under the most it holds. */
export const sagOf = (task: BridgeTask, taken: readonly number[], thick: number): number =>
  task.kind === 'load' ? Math.min(1.35, sumOf(task.pieces, taken) / task.goal) * thick * 1.5 : 0;

/** How far under the deck the bridge is at `x`. */
export function sagAt({ deck }: BridgeLayout, deep: number, x: number): number {
  const part = clamp((x - deck.left) / (deck.right - deck.left), 0, 1);
  return deep * 4 * part * (1 - part);
}

const PLANKS = 14;

/** The planks of a bridge hanging `deep`, each from its left upper corner. */
export function planksOf(layout: BridgeLayout, deep: number) {
  const { left, right } = layout.deck;
  const width = (right - left) / PLANKS;
  return Array.from({ length: PLANKS }, (_, i) => {
    const x = left + i * width;
    const [y, next] = [sagAt(layout, deep, x), sagAt(layout, deep, x + width)];
    return { x, y, width, turn: Math.atan2(next - y, width) };
  });
}

/** The laid pieces end to end, and under each its name, in the upper of two rows where it has room. */
export function layLogs(
  { deck }: BridgeLayout,
  { goal, pieces }: { goal: number; pieces: readonly Piece[] },
  taken: readonly number[],
  textOf: (piece: Piece) => string,
) {
  const span = deck.right - deck.left;
  // One marked in much too small a unit is still seen; the longest gives it the room.
  const real = taken.map((i) => (pieces[i]!.size / goal) * span);
  const widths = real.map((width) => Math.max(LOG.twig, width));
  const longest = widths.indexOf(Math.max(...widths.filter((width) => width <= span)));
  const over = widths.reduce((sum, width, i) => sum + width - real[i]!, 0);
  if ((widths[longest] ?? 0) - over >= LOG.twig) widths[longest]! -= over;
  let x = deck.left;
  /** How far right the names of each row reach. */
  const reach = [-Infinity, -Infinity];
  return taken.map((i, place) => {
    const piece = pieces[i]!;
    const text = textOf(piece);
    const width = widths[place]!;
    const half = nameWidth(text, NAMES.laid) / 2;
    const free = reach.findIndex((right) => right <= x + width / 2 - half);
    const row = free >= 0 ? free : reach.indexOf(Math.min(...reach));
    const name = Math.max(x + width / 2, reach[row]! + half);
    reach[row] = name + half + 4;
    const log = { i, x, text, row, name, width: Math.min(width, span * 1.25) };
    x += width;
    return log;
  });
}

/** Where the animals of a trip stand on the bridge before they go. */
const standAt = ({ deck }: BridgeLayout, place: number, count: number): number =>
  deck.left + ((deck.right - deck.left) * (place + 1)) / (count + 1);

/**
 * Where who crosses is at a `share` of the way: a herd keeps its distances until the last one is out
 * of sight, and a thirsty one stops at the trough.
 */
export function goersAt(
  layout: BridgeLayout,
  task: BridgeTask,
  taken: readonly number[],
  share: number,
): Point[] {
  const { deck, way, trough } = layout;
  const deep = sagOf(task, taken, deck.thick);
  const from =
    task.kind === 'load'
      ? taken.map((_, place) => standAt(layout, place, taken.length))
      : [way.from];
  const far = (task.kind === 'trough' ? trough.guest : way.out) - from[0]!;
  return from.map((start) => {
    const x = start + far * share;
    return { x, y: deck.y + 6 + sagAt(layout, deep, x) };
  });
}

/** At this share of its way a traveller stands on the far bank. */
export const shareOver = ({ way }: BridgeLayout): number =>
  (way.over - way.from) / (way.out - way.from);

/** In milliseconds: how long too much holds before it falls, and how long it falls, as `.bridge-falls`. */
export const FALL = { load: 380, log: 800, lasts: 500 };

/** How something falls into the river: `after` how many milliseconds, how far aside, and turning. */
export const falling = (
  { deck, shore }: BridgeLayout,
  { after, aside = 0, turn }: { after: number; aside?: number; turn: number },
) =>
  ({
    '--dx': `${aside}px`,
    '--dy': `${shore.edge - deck.y}px`,
    '--turn': `${turn}deg`,
    animationDelay: `${after}ms`,
  }) as CSSProperties;

/** When what was too much is in the water, from the moment it was laid. */
export const splashAfter = ({ kind }: BridgeTask): number =>
  kind === 'trough' ? 350 : (kind === 'load' ? FALL.load : FALL.log) + FALL.lasts * 0.8;

/**
 * Where the rails, the train and the singers to pick from lie on a screen, and how the train goes round.
 * In the screen's pixels; `size` is a unit of the art's in them.
 */
import type { Point } from '../../components/oak/layout';
import { isLarge, isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import { HEIGHTS } from '../../engine/song';
import { CARS, SINGERS } from '../../engine/songTrain';
import { clamp } from '../../utils/clamp';

/** The two clearings: the picture's size and its rails' half axes as seen. As LOOPS in `art/railway.py`. */
export const LOOPS = {
  'ring-tall': { width: 620, height: 900, a: 150, b: 190 },
  'ring-wide': { width: 1240, height: 760, a: 400, b: 165 },
} as const;
export type Loop = keyof typeof LOOPS;

/** The camera stands this high over the rails, so a circle is seen this flat. */
const FLAT = Math.sin((40 * Math.PI) / 180);
const TURN = Math.PI * 2;
/** What stands over the rails' far side and under the near one, in units. */
const OVER = 108;
const AROUND = 140;
/** From the engine to the first car this much more than between two cars. */
const ENGINE = 14;
const STEPS = 720;

export const BUTTONS = 56;
/** On a low screen the buttons take this much beside the singers, and the words this much over them. */
export const BESIDE = 150;
const WORDS = 40;
/** What lies inside the rails at their far side begins this much under them, in units. */
const INSIDE = 28;
/** The tallest rider in units, and the line of right answers in a row with its gap. */
const RIDER = 85;
const LINE = 30;
/** How large one of a family is beside its animal's usual size, by its height: the lower, the larger. */
export const FAMILY_SIZES = [1.1, 0.98, 0.86, 0.73, 0.6] as const;

interface Spread {
  left: number;
  top: number;
  width: number;
}
export interface TrainLayout {
  loop: Loop;
  size: number;
  /** The rails' middle. */
  middle: Point;
  ring: Spread;
  /** The same picture spread over the screen, behind one that does not reach its edges. */
  back: Spread | null;
  /** Inside the rails, where the singers to pick from stand. */
  inside: Room;
  low: boolean;
  /** The words: on a low screen the train runs along its top, so they lie inside the rails. */
  words: { x: number; top: number; most: number };
  /** The buttons' middle: under the rails, or inside them on a low screen. */
  buttons: Point;
}

/** The way along the rails, so that the cars keep their distance: seen flat, equal turns are not equal lengths. */
function measure(a: number, b: number): readonly number[] {
  const deep = b / FLAT;
  const table = [0];
  for (let i = 1; i <= STEPS; i++) {
    const [now, last] = [(i / STEPS) * TURN, ((i - 1) / STEPS) * TURN];
    const x = a * (Math.cos(now) - Math.cos(last));
    const y = deep * (Math.sin(now) - Math.sin(last));
    table.push(table[i - 1]! + Math.hypot(x, y));
  }
  return table;
}
/** A loop's lengths in units: once round it, between two cars, and to where the engine waits. */
function railsOf(loop: Loop, gap: number, waits: number) {
  const table = measure(LOOPS[loop].a, LOOPS[loop].b);
  return { table, round: table[STEPS]!, gap, park: table[Math.round(STEPS * waits)]! };
}
export const RAILS = {
  'ring-tall': railsOf('ring-tall', 136, 0.375),
  'ring-wide': railsOf('ring-wide', 124, 0.4),
};

/** Whether the words lie inside the rails. A window a little higher than wide can be low under the bar, but its ring is tall. */
const isLowRing = (safe: Room): boolean => isLow(safe) && safe.top + safe.height <= safe.width;

export function layTrain(screen: { width: number; height: number }, safe: Room): TrainLayout {
  const { width: W, height: H } = screen;
  const low = isLowRing(safe);
  const tall = H > W && !low;
  const loop = tall ? 'ring-tall' : 'ring-wide';
  const { width, height, a, b } = LOOPS[loop];
  const roof = safe.top + (low ? -34 : (tall ? 66 : 20) + promptExtra(safe));
  const floor = H - safe.top - safe.height + (low ? 0 : BUTTONS + 26);
  const room = H - roof - floor;
  const cover = Math.max(W / width, H / height);
  const size = Math.min(
    (safe.width - 84) / (2 * a + 40),
    room / (2 * b + AROUND),
    Math.max(cover, 1.7),
  );
  const stands = roof + (OVER + b) * size + (room - (2 * b + AROUND) * size) / 2;
  const middle = {
    x: safe.left + safe.width / 2,
    y: height * size < H ? stands : clamp(stands, H - (height * size) / 2, (height * size) / 2),
  };
  const wide = tall ? (2 * a - 132) * size : Math.min((2 * a - (low ? 130 : 154)) * size, 860);
  // How far from the middle their room goes; on the tall ring's near side the riders reach far into it.
  const [up, down] = tall ? [b - 18, b - 128] : [b - 30, b - 54];
  return {
    loop,
    size,
    middle,
    ring: {
      left: middle.x - (width * size) / 2,
      top: middle.y - (height * size) / 2,
      width: width * size,
    },
    back:
      size < cover
        ? { left: (W - width * cover) / 2, top: (H - height * cover) / 2, width: width * cover }
        : null,
    inside: {
      left: middle.x - wide / 2,
      top: middle.y - up * size + (low ? WORDS : 0),
      width: wide,
      height: (up + down) * size - (low ? WORDS : 0),
    },
    low,
    words: {
      x: middle.x,
      top: low ? middle.y - (b - INSIDE) * size : safe.top + 8,
      most: safe.width - 144,
    },
    buttons: low
      ? { x: middle.x + wide / 2 - BESIDE / 2 - 24 * size, y: middle.y + WORDS / 2 }
      : { x: middle.x, y: H - floor + BUTTONS / 2 + 14 },
  };
}

/**
 * How far under the bar the line of right answers in a row may lie: over the train where the ring is
 * tall, and inside the rails of a wide one, whose far side comes right up to the bar.
 */
export function streakFoot(
  safe: Room,
  screen: { width: number; height: number },
  tallest = 1,
): number {
  const { loop, middle, size, low } = layTrain(screen, safe);
  const far = middle.y - LOOPS[loop].b * size - safe.top;
  if (loop === 'ring-tall')
    return Math.min(90 + promptExtra(safe), far - RIDER * tallest * size - LINE);
  const inside = far + INSIDE * size;
  // On a low screen the words lie there already.
  return low ? inside + WORDS : inside;
}

/** The same over a family, whose big one is taller. */
export const familyFoot = (safe: Room, screen: { width: number; height: number }): number =>
  streakFoot(safe, screen, FAMILY_SIZES[0]);

/** Where on the screen, and which way, something `along` the rails goes. */
export function onRails(
  { loop, size, middle }: TrainLayout,
  along: number,
): Point & { turn: number } {
  const { a, b } = LOOPS[loop];
  const { round, table } = RAILS[loop];
  const at = ((along % round) + round) % round;
  let [low, high] = [0, STEPS];
  while (high - low > 1) {
    const half = (low + high) >> 1;
    if (table[half]! <= at) low = half;
    else high = half;
  }
  const t = ((low + (at - table[low]!) / (table[high]! - table[low]!)) / STEPS) * TURN;
  return {
    x: middle.x + size * a * Math.cos(t),
    y: middle.y - size * b * Math.sin(t),
    turn: Math.atan2((b / FLAT) * Math.cos(t), -a * Math.sin(t)),
  };
}

/** How far along the rails a car is behind an engine at `place`. */
export const behind = ({ loop }: TrainLayout, place: number, car: number): number =>
  place - ENGINE - (car + 1) * RAILS[loop].gap;

/** Which of its drawn `ways` something that turns shows. */
export const wayOf = (turn: number, ways: number): number =>
  ((Math.round(turn / (Math.PI / 24)) % ways) + ways) % ways;

/** The share of a lap at a share of its time: it gathers speed, and slows down again at the end. */
export function eased(part: number): number {
  if (part < 0.15) return (part * part) / 0.255;
  if (part > 0.85) return 1 - ((1 - part) * (1 - part)) / 0.255;
  return (part - 0.075) / 0.85;
}

/** What a finger needs, also where the room is less. */
const FINGER = 44;
export interface Cell extends Point {
  d: number;
}

/** Places inside the rails for `count` singers, as large as there is room for. */
export function laySingers({ inside, low, buttons, loop }: TrainLayout, count: number): Cell[] {
  const room = low ? { ...inside, width: buttons.x - BESIDE / 2 - inside.left } : inside;
  const fit = (inRow: number) =>
    Math.min(room.width / inRow, room.height / Math.ceil(count / inRow), 170);
  const inRow = Array.from({ length: count }, (_, i) => i + 1).reduce((best, n) =>
    fit(n) > fit(best) ? n : best,
  );
  const d = Math.max(fit(inRow), FINGER);
  const rows = Math.ceil(count / inRow);
  // The tall ring is narrow at its top, so there they stand at the foot of their room.
  const rest = room.height - rows * d;
  const spare = loop === 'ring-tall' ? rest : Math.max(rest / 2, 0);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / inRow);
    const here = Math.min(inRow, count - row * inRow);
    return {
      x: room.left + room.width / 2 + ((i % inRow) - (here - 1) / 2) * d,
      y: room.top + spare + (row + 0.5) * d,
      d,
    };
  });
}

/** The board for a song of the child's own, the singers and the signs, in the screen's pixels. */
export interface BoardLayout {
  words: { x: number; top: number; most: number };
  board: { x: number; y: number; width: number; height: number };
  /** Round the places, inside the board. */
  pad: number;
  column: number;
  row: number;
  singers: Cell[];
  signs: Point;
  /** How wide the signs' room is, where they stand beside the board. */
  beside: number | null;
}

/** The signs' row, and what is left between the parts. */
const SIGNS = 84;
const GAP = 14;
const PAD = 8;
/** On a low screen the singers and the signs stand in a column this wide. */
const COLUMN = 212;

export function layBoard(safe: Room): BoardLayout {
  const low = isLow(safe);
  const large = isLarge(safe);
  const words = safe.top + 8;
  const top = words + (low ? 38 : 48 + promptExtra(safe)) + GAP / 2;
  const foot = safe.top + safe.height - 8;
  if (low) {
    const row = Math.min((foot - top - 2 * PAD) / HEIGHTS, 84);
    const column = Math.min((safe.width - COLUMN - 3 * GAP - 2 * PAD) / CARS, row * 1.5);
    const width = column * CARS + 2 * PAD;
    const left = safe.left + (safe.width - width - GAP - COLUMN) / 2;
    const d = 62;
    const middle = left + width + GAP + COLUMN / 2;
    const rows = 2;
    return {
      words: { x: left + width / 2, top: words, most: width },
      board: { x: left, y: top, width, height: row * HEIGHTS + 2 * PAD },
      pad: PAD,
      column,
      row,
      singers: SINGERS.map((_, i) => ({
        x: middle + ((i % 3) - 1) * d,
        y: safe.top + 8 + (Math.floor(i / 3) + 0.5) * d,
        d,
      })),
      signs: { x: middle, y: (safe.top + 8 + rows * d + foot) / 2 },
      beside: COLUMN,
    };
  }
  const wide = safe.width - 2 * PAD;
  const d = Math.min((wide - 8) / SINGERS.length, large ? 100 : 62);
  const column = Math.min((wide - 2 * PAD) / CARS, large ? 92 : 60);
  const room = foot - top - d - SIGNS - 2 * GAP - 2 * PAD;
  const row = Math.min(room / HEIGHTS, column * 1.35, large ? 84 : 62);
  // What is left over goes between the parts.
  const gap = GAP + Math.min((room - row * HEIGHTS) / 3, large ? 30 : 26);
  const width = column * CARS + 2 * PAD;
  const height = row * HEIGHTS + 2 * PAD;
  const middle = safe.left + safe.width / 2;
  const from = top + (gap - GAP);
  return {
    words: { x: middle, top: words, most: safe.width - 16 },
    board: { x: middle - width / 2, y: from, width, height },
    pad: PAD,
    column,
    row,
    singers: SINGERS.map((_, i) => ({
      x: middle + (i - (SINGERS.length - 1) / 2) * d,
      y: from + height + gap + d / 2,
      d,
    })),
    signs: { x: middle, y: from + height + 2 * gap + d + SIGNS / 2 },
    beside: null,
  };
}

/** The place and the height nearest to a point of the board. */
export const cellAt = (
  { column, row, pad }: Pick<BoardLayout, 'column' | 'row' | 'pad'>,
  x: number,
  y: number,
): { place: number; height: number } => ({
  place: clamp(Math.floor((x - pad) / column), 0, CARS - 1),
  height: HEIGHTS - 1 - clamp(Math.floor((y - pad) / row), 0, HEIGHTS - 1),
});

/** The car of a waiting train that is near a point, or null. */
export function carAt(layout: TrainLayout, x: number, y: number): number | null {
  const { size, loop } = layout;
  const near = Array.from({ length: CARS }, (_, car) => {
    const at = onRails(layout, behind(layout, RAILS[loop].park, car));
    return { car, far: Math.hypot(at.x - x, at.y - 40 * size - y) };
  }).sort((a, b) => a.far - b.far)[0]!;
  return near.far < 80 * size ? near.car : null;
}

/**
 * Which frame of a living piece shows when. The scripts in `art/` draw the frames in the order written here.
 *
 * An animal (`art/joints.py`) has a grid at rest, or a grid it goes by: it gets up, and then come the frames of one
 * stride. Lallipall (`art/him-model.ts`) has a row of eleven poses.
 */

import { clamp } from '../utils/clamp';

/** `sorry` is Lallipall's alone (`art/him-model.ts`). */
export type Act = 'idle' | 'sing' | 'eat' | 'meal' | 'taste' | 'sleep' | 'stand' | 'sorry';

/** How a piece's frames lie in its picture. */
export interface Strip {
  frames: number;
  /** How many to a row, of one on joints. */
  columns?: number;
  /** Of one that goes: how far a stride takes it, in the units of its box; 0 for one that flies. */
  goes?: number;
  /** In how many frames it gets up before that. */
  rises?: number;
  /** How wide its box is, in units, so that its size on the screen can be told. */
  wide?: number;
}

const strips = new WeakMap<readonly number[], Strip>();
/**
 * A box is left, top, width, height, and then what a strip has, as `art/pack.py` writes it. The same one for the same
 * box, so that nobody starts anew for it.
 */
export function stripOf(box: readonly number[]): Strip {
  const known = strips.get(box);
  if (known) return known;
  const [, , wide, , frames = 1, columns, goes, rises] = box;
  const strip: Strip = columns ? { frames, columns, goes, rises, wide } : { frames };
  strips.set(box, strip);
  return strip;
}

/** Where a frame lies in its picture, and how many lie across and down. */
export function cellOf({ frames, columns: across = frames }: Strip, frame: number) {
  return {
    column: frame % across,
    row: Math.floor(frame / across),
    across,
    down: Math.ceil(frames / across),
  };
}

export const goesBy = ({ goes }: Strip): boolean => goes !== undefined;

const [REST, SHUT] = [0, 1];

/** Milliseconds: one stretch of idling, a note with its rest, and a meal. */
const STRETCH = 2600;
const NOTE = 600;
const NOTES = 3;
const MEAL = 3000;
/** A frame of one on joints, and how long its stride takes when nothing says how fast it goes. */
const FRAME = 40;
const BEAT = 26;
const strideOf = ({ frames, rises = 0 }: Strip) => frames - rises;

type Row = readonly (readonly [frame: number, ms: number])[];

/** What a piece does as it rests; a look and a thought are held for as long as it likes. */
interface Rests {
  blink: Row;
  twice: Row;
  looks: readonly ((hold: number) => Row)[];
  song: Row;
  /** The frames it holds. */
  sleep: number;
  sorry: number;
}

/** Goes there frame by frame, `turn` milliseconds each, stays, and comes back the same way. */
const there =
  (turn: number, ...way: number[]) =>
  (hold: number): Row => [
    ...way.slice(0, -1).map((frame) => [frame, turn] as const),
    [way[way.length - 1]!, hold],
    ...way
      .slice(0, -1)
      .reverse()
      .map((frame) => [frame, turn] as const),
  ];
const ROW: Rests = {
  blink: [[SHUT, 120]],
  twice: [
    [SHUT, 120],
    [REST, 120],
    [SHUT, 120],
  ],
  looks: [there(60, 2, 3, 4), there(60, 5, 6, 7)],
  song: [
    [8, 70],
    [9, 300],
    [8, 70],
  ],
  sleep: SHUT,
  sorry: 10,
};

const lids: Row = [
  [1, 40],
  [2, 80],
  [1, 40],
];
const GRID: Rests = {
  blink: lids,
  twice: [...lids, [REST, 80], ...lids],
  looks: [
    there(50, 3, 4, 5, 6),
    there(50, 7, 8, 9, 10),
    // It tilts its head and thinks; and its tail goes round once.
    there(50, 16, 17, 18),
    () => [19, 20, 21, 22, 23].map((frame) => [frame, 80] as const),
  ],
  // A breath first, then the call, and it lets go.
  song: [
    [11, 90],
    [12, 50],
    [13, 170],
    [14, 150],
    [15, 80],
  ],
  sleep: 2,
  sorry: REST,
};
/** Of one with a grid: one bite chewed, over and over. */
const BITE = 260;
const chews: Row = [[15, BITE / 2]];

/** The frames of a meal (`EATS` in `art/joints.py`): it takes the food up, bites and chews three times, and lets it go. */
const TAKES: Row = [
  [0, 80],
  [1, 80],
  [2, 80],
  [3, 200],
];
const OPENS: Row = [
  [4, 80],
  [5, 160],
];
const CHEWS: Row = [
  [6, 120],
  [7, 120],
  [8, 80],
  [9, 120],
  [8, 80],
  [10, 80],
];
const GLAD: Row = [
  [11, 280],
  [3, 80],
  [2, 80],
  [1, 80],
  [0, 80],
];
const BITES = 3;
const meal: Row = [
  ...TAKES,
  ...Array.from({ length: BITES }, () => [...OPENS, ...CHEWS]).flat(),
  ...GLAD,
];
const lasts = (row: Row) => row.reduce((sum, [, ms]) => sum + ms, 0);
export const MEAL_MS = lasts(meal);
/** When its mouth shuts on each bite. */
export const BITES_AT: readonly number[] = Array.from(
  { length: BITES },
  (_, i) => lasts(TAKES) + lasts(OPENS) + i * (lasts(OPENS) + lasts(CHEWS)),
);
/** The frame in which it has the food. */
const HAS_FOOD = 3;

const restsOf = ({ columns }: Strip): Rests => (columns ? GRID : ROW);

/** The acts that are one frame, held. */
const HELD = new Set<Act>(['stand', 'sleep', 'sorry']);
export const isHeld = (act: Act): boolean => HELD.has(act);

/** A number from 0 to 1 that is always the same for the same piece and stretch. */
function chance(seed: number, turn: number): number {
  const x = Math.sin(seed * 127.1 + turn * 311.7 + 74.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The frame that is on at `t` of a row of frames with their milliseconds; at rest after the last. */
function inRow(row: Row, t: number): number {
  let end = 0;
  for (const [frame, ms] of row) {
    end += ms;
    if (t < end) return frame;
  }
  return REST;
}

/** In each stretch a piece rests a while, and then blinks once or twice, looks round or does what else it can. */
function idle(strip: Strip, seed: number, t: number): number {
  const turn = Math.floor(t / STRETCH);
  const from = 200 + chance(seed, turn) * 900;
  const since = t - turn * STRETCH - from;
  if (since < 0) return REST;
  const { blink, twice, looks } = restsOf(strip);
  const what = chance(seed + 0.5, turn);
  if (what < 0.4) return inRow(blink, since);
  if (what < 0.55) return inRow(twice, since);
  const which = Math.min(looks.length - 1, Math.floor(((what - 0.55) / 0.45) * looks.length));
  return inRow(looks[which]!(400 + chance(seed + 0.25, turn) * 650), since);
}

/** The frame of a piece `t` milliseconds into its act; `seed` keeps two pieces from moving together. */
export function frameAt(strip: Strip, act: Act, seed: number, t: number): number {
  const { frames, columns, rises = 0 } = strip;
  if (frames <= 1) return REST;
  if (act === 'meal') return inRow(meal, t);
  if (goesBy(strip)) return act === 'stand' ? rises : goingAt(strip, t, 0);
  const rests = restsOf(strip);
  if (act === 'sleep' || act === 'sorry') return rests[act];
  if (act === 'stand') return REST;
  if (columns && (act === 'eat' || (act === 'taste' && t < MEAL))) return inRow(chews, t % BITE);
  if (act === 'sing' && t < NOTE * NOTES) return inRow(rests.song, t % NOTE);
  return idle(strip, seed, t);
}

/** The one frame of an act for whoever asks for less motion. */
export const heldAt = (strip: Strip, act: Act): number =>
  act === 'meal' ? HAS_FOOD : frameAt(strip, 'stand', 0, 0);

/** Of one that goes: the frame after `strides` of its strides and `ms` at its own pace. */
export function goingAt(strip: Strip, ms: number, strides: number): number {
  const count = strideOf(strip);
  // Wings beat faster than legs go.
  const at = Math.floor(ms / (strip.goes ? FRAME : BEAT) + strides * count) % count;
  return (strip.rises ?? 0) + at;
}

/** Strides a second: slower than this it would hang in the air, and faster nobody sees its legs. */
const PACE = { least: 0.7, most: 5 };

/** How many strides `came` pixels in `ms` are, `goes` pixels to one. */
export const stridesOf = (came: number, goes: number, ms: number): number =>
  clamp(came / goes, (PACE.least * ms) / 1000, (PACE.most * ms) / 1000);

/** Getting up, or sitting down again when it goes backwards; null once it is done. */
export function risingAt({ rises = 0 }: Strip, ms: number, down = false): number | null {
  const at = Math.floor(ms / FRAME);
  if (at >= rises) return null;
  return down ? rises - 1 - at : at;
}

/**
 * Peitus: where heaps of leaves lie on the meadow, whom a sentence sends the child to find, and
 * where the fox looks when the child hides. Pure and without words; the pack holds those. Lengths
 * are the meadow's own units, `y` grows downwards and a thing stands on its `y`.
 */
import type { RngFunction } from '../types/game';
import { leastMet, nothingMet, type Rested } from './rested';
import { getRandom, shuffle } from './rng';
import { ROUND_LIVES } from './round';

export type MeadowThing = 'tree' | 'house' | 'rock' | 'stump' | 'toadstool';
export type MeadowAnimal =
  'hedgehog' | 'rabbit' | 'frog' | 'mouse' | 'owl' | 'duck' | 'snail' | 'bear' | 'rooster';
type PlainWay = 'under' | 'beside' | 'behind' | 'front' | 'on';
export type HidingWay = PlainWay | 'between';

export type Hiding =
  | { thing: MeadowThing; way: PlainWay }
  | { thing: MeadowThing; way: 'between'; other: MeadowThing };

/**
 * What happened before the animal came to its heap, in the numbers of other heaps. In `follow` it
 * went where another one was, which is in `other` now, and in `swap` the two changed places.
 */
export type Tale =
  | { kind: 'moved'; from: number; nowFirst: boolean }
  | { kind: 'chain'; from: number; then: number }
  | { kind: 'follow' | 'swap'; other: number };

/** "Behind the rock", or "behind something, but not the rock", or a tale that ends behind the rock. */
export interface Clue {
  heap: number;
  /** One thing, or two of them, with a heap that lies the same way. */
  not?: readonly MeadowThing[];
  tale?: Tale;
}

export interface HideAndSeek {
  /** The heaps the child looks in; each hides an animal. */
  seek: { heaps: Hiding[]; clues: Clue[] };
  /** The heaps the child hides in, and for each go the ones the fox looks in, as it names them. */
  hide: { heaps: Hiding[]; looks: number[][] };
}

export const FINDS = 5;
export const HIDES = 3;
/** A caught squirrel hides again while there are lives. */
const SPARE_HIDES = ROUND_LIVES - 1;

/** The level from which something also lies between two things. */
export const BETWEEN_FROM = 5;
/** From here on the fox looks in one heap more. */
const MORE_LOOKS_FROM = 7;
const NOT_FROM = 9;
const NOT_TWICE_FROM = 11;
/** Where someone was and is now, then three sentences, then two animals that change places. */
const MOVED_FROM = 13;
const NOW_FIRST_FROM = 15;
const THREE_FROM = 17;
const SWAP_FROM = 19;
/** How often a clue says what the place is not once it could tell a tale. */
const NOT_AMONG_TALES = 0.25;

/** How wide a heap is, and how near another one may lie. */
export const HEAP = 66;
const APART = HEAP * 1.02;

interface Thing {
  /** Of its picture on the meadow. */
  w: number;
  h: number;
  /** How far up it, and how far to its side from the middle, a heap lies: shares of `h` and `w`. */
  top: number;
  side: number;
  /** Where it can hide someone and still be seen to. */
  ways: readonly PlainWay[];
}
export const THINGS: Record<MeadowThing, Thing> = {
  tree: { w: 172, h: 195, top: 0.9, side: 0.2, ways: ['under', 'beside', 'behind'] },
  house: { w: 128, h: 130, top: 0.9, side: 0.5, ways: ['front', 'behind', 'beside'] },
  rock: { w: 88, h: 83, top: 0.9, side: 0.5, ways: ['behind', 'on', 'beside', 'front'] },
  stump: { w: 138, h: 56, top: 0.72, side: 0.5, ways: ['on', 'behind', 'front', 'beside'] },
  toadstool: { w: 104, h: 72, top: 0.9, side: 0.5, ways: ['behind', 'front', 'beside'] },
};
const NAMES = Object.keys(THINGS) as MeadowThing[];

const HIDINGS: readonly Hiding[] = NAMES.flatMap((thing) =>
  THINGS[thing].ways.map((way) => ({ thing, way })),
);
const BEHIND = HIDINGS.filter((heap) => heap.way === 'behind');
const NOT_BEHIND = HIDINGS.filter((heap) => heap.way !== 'behind');
/** The only neighbours with room for a heap in the middle whichever way the screen is turned. */
const BETWEEN: Hiding = { thing: 'rock', way: 'between', other: 'stump' };

type Shares = Record<MeadowThing, readonly [number, number]>;
/** Where the things stand, as shares of an upright and of a wide meadow. */
const TALL: Shares = {
  tree: [0.23, 0.53],
  house: [0.79, 0.51],
  rock: [0.17, 0.72],
  stump: [0.68, 0.74],
  toadstool: [0.32, 0.93],
};
const WIDE: Shares = {
  tree: [0.13, 0.62],
  house: [0.84, 0.6],
  rock: [0.4, 0.6],
  stump: [0.62, 0.78],
  toadstool: [0.27, 0.9],
};

export interface Meadow {
  w: number;
  h: number;
  /** Pixels to a unit. */
  unit: number;
  things: Record<MeadowThing, { x: number; y: number }>;
}

/** The meadow on a screen of `width` by `height` pixels, in units. */
export function meadowOf(width: number, height: number): Meadow {
  const tall = height > width;
  const unit = tall ? Math.min(width / 390, height / 760) : Math.min(width / 900, height / 600);
  const [w, h] = [width / unit, height / unit];
  const at = (thing: MeadowThing) => {
    const [x, y] = (tall ? TALL : WIDE)[thing];
    return { x: x * w, y: y * h };
  };
  return {
    w,
    h,
    unit,
    things: {
      tree: at('tree'),
      house: at('house'),
      rock: at('rock'),
      stump: at('stump'),
      toadstool: at('toadstool'),
    },
  };
}

/** Where a heap lies; `back` when its thing covers a part of it. */
export function heapAt(meadow: Meadow, heap: Hiding): { x: number; y: number; back: boolean } {
  const { x, y } = meadow.things[heap.thing];
  const { w, h, top, side: out } = THINGS[heap.thing];
  /** The side with more room. */
  const side = x < meadow.w / 2 ? 1 : -1;
  switch (heap.way) {
    case 'on':
      return { x, y: y - h * top, back: false };
    case 'under':
      return { x, y: y + 6, back: false };
    case 'front':
      return { x: x - side * w * 0.12, y: y + HEAP * 0.34, back: false };
    case 'behind':
      return {
        x: x + side * (w * 0.5 + HEAP * 0.02),
        y: y - Math.max(h * 0.3, HEAP * 0.3),
        back: true,
      };
    case 'beside':
      return { x: x + side * (w * out + HEAP * 0.56), y: y + 6, back: false };
    case 'between': {
      // In the middle of the gap, not of the two feet.
      const far = meadow.things[heap.other];
      const gap = Math.sign(far.x - x) * (w - THINGS[heap.other].w);
      return { x: (x + far.x) / 2 + gap / 4, y: (y + far.y) / 2 + 6, back: false };
    }
  }
}

/** The smallest upright and wide meadow; on any other the heaps lie no nearer to each other. */
const MEADOWS = [meadowOf(390, 760), meadowOf(900, 600)];

/** Whether two heaps lie clear of each other whichever way the screen is turned. */
const apart = (a: Hiding, b: Hiding): boolean =>
  MEADOWS.every((meadow) => {
    const [one, two] = [heapAt(meadow, a), heapAt(meadow, b)];
    return Math.hypot(one.x - two.x, (one.y - two.y) * 1.3) >= APART;
  });

/** A heap between two things is beside each of them too, so none lies at their side. */
const blurs = (a: Hiding, b: Hiding): boolean =>
  a.way === 'between' &&
  (b.way === 'beside' || b.way === 'behind') &&
  (b.thing === a.thing || b.thing === a.other);

const fits = (heap: Hiding, laid: readonly Hiding[]): boolean =>
  laid.every((one) => apart(heap, one) && !blurs(heap, one) && !blurs(one, heap));

/** Heaps clear of each other: `first`, then two at one thing, so the little word matters. */
function layHeaps(
  count: number,
  first: readonly Hiding[],
  hidings: readonly Hiding[],
  rng: RngFunction,
): Hiding[] {
  const twice = getRandom(NAMES, rng);
  const pool = shuffle([...hidings], rng);
  const heaps: Hiding[] = [];
  for (const heap of [...first, ...pool.filter((one) => one.thing === twice), ...pool]) {
    if (heaps.length < count && fits(heap, heaps)) heaps.push(heap);
  }
  return shuffle(heaps, rng);
}

const heapsAt = (level: number): number => (level < 3 ? 7 : level < 5 ? 8 : 9);
const middle = (level: number): Hiding[] => (level < BETWEEN_FROM ? [] : [BETWEEN]);

function dealSeek(level: number, rng: RngFunction): HideAndSeek['seek'] {
  // Between two things or behind three: there is no room for both.
  const twice = level >= NOT_TWICE_FROM && rng() < 0.6;
  const between = twice ? [] : middle(level);
  const count = heapsAt(level);
  if (level < NOT_FROM) {
    const heaps = layHeaps(count, between, HIDINGS, rng);
    return { heaps, clues: ask(heaps, between, rng).map((heap) => ({ heap })) };
  }
  // Two heaps behind things, or three, and no more, so that "not behind the X" leaves one.
  const most = twice ? 3 : 2;
  let back: Hiding[] = [];
  while (back.length < most) {
    back = [];
    for (const heap of shuffle([...BEHIND], rng))
      if (back.length < most && fits(heap, [...between, ...back])) back.push(heap);
  }
  const heaps = layHeaps(count, [...between, ...back], NOT_BEHIND, rng);
  // The heaps leave as they are found, so this is asked first, while the other one is still there.
  const first = heaps.indexOf(back[0]!);
  const rest = ask(heaps, [...between, back[0]!], rng).filter((heap) => heap !== first);
  return { heaps, clues: tell(level, heaps, [first, ...rest], rng) };
}

/** Five heaps in any order, those that `must` be asked for among them. */
function ask(heaps: readonly Hiding[], must: readonly Hiding[], rng: RngFunction): number[] {
  const chosen = must.map((heap) => heaps.indexOf(heap));
  const others = shuffle([...heaps.keys()], rng).filter((i) => !chosen.includes(i));
  return shuffle([...chosen, ...others.slice(0, FINDS - chosen.length)], rng);
}

/** Each of the heaps `asked` for as a clue that only reading to its end gives away. */
function tell(
  level: number,
  heaps: readonly Hiding[],
  asked: readonly number[],
  rng: RngFunction,
): Clue[] {
  return asked.map((heap, turn) => {
    // The ones asked for before are gone from the meadow.
    const others = shuffle([...heaps.keys()], rng).filter(
      (i) => i !== heap && !asked.slice(0, turn).includes(i),
    );
    const alike = others.map((i) => heaps[i]!).filter(({ way }) => way === heaps[heap]!.way);
    const most = level < NOT_TWICE_FROM ? 1 : 2;
    const mayDeny = alike.length > 0 && alike.length <= most;
    if (mayDeny && (level < MOVED_FROM || rng() < NOT_AMONG_TALES))
      return { heap, not: alike.map(({ thing }) => thing) };
    if (level < MOVED_FROM) return { heap };
    const [one = 0, two = 0] = others;
    if (level < THREE_FROM)
      return {
        heap,
        tale: { kind: 'moved', from: one, nowFirst: level >= NOW_FIRST_FROM && rng() < 0.5 },
      };
    const kinds =
      level < SWAP_FROM ? (['chain', 'follow'] as const) : (['swap', 'follow'] as const);
    const kind = getRandom(kinds, rng) ?? 'follow';
    return {
      heap,
      tale: kind === 'chain' ? { kind, from: one, then: two } : { kind, other: one },
    };
  });
}

function dealHide(level: number, rng: RngFunction): HideAndSeek['hide'] {
  const heaps = layHeaps(heapsAt(level) - 2, middle(level), HIDINGS, rng);
  const looks = Array.from({ length: HIDES + SPARE_HIDES }, (_, go) =>
    shuffle([...heaps.keys()], rng).slice(
      0,
      (level < MORE_LOOKS_FROM ? 2 : 3) + Math.min(go, HIDES - 1),
    ),
  );
  return { heaps, looks };
}

/** What the learner's memory calls a clue. */
export const clueName = ({ heaps }: HideAndSeek['seek'], { heap, not, tale }: Clue): string => {
  const { thing, way, ...between } = heaps[heap]!;
  if (not) return `${way} not ${[...not].sort().join(' ')}`;
  return [...(tale ? [tale.kind] : []), way, thing, ...Object.values(between)].join(' ');
};
export const cluesIn = (seek: HideAndSeek['seek']): string[] =>
  seek.clues.map((clue) => clueName(seek, clue));

export const dealHideAndSeek = (
  level: number,
  rng: RngFunction,
  rested: Rested = nothingMet(),
): HideAndSeek => ({
  seek: leastMet(() => dealSeek(level, rng), cluesIn, rested),
  hide: dealHide(level, rng),
});

/**
 * The heaps the fox goes through: the ones it named, the nearest to the squirrel last, up to the one
 * it hides in.
 */
export function foxWalk(
  meadow: Meadow,
  heaps: readonly Hiding[],
  looks: readonly number[],
  hidden: number,
): number[] {
  const own = heaps[hidden];
  if (!own) return [...looks];
  const home = heapAt(meadow, own);
  const far = (i: number) => {
    const heap = heaps[i];
    if (!heap) return 0;
    const { x, y } = heapAt(meadow, heap);
    return Math.hypot(x - home.x, y - home.y);
  };
  return [...looks].sort((a, b) => far(b) - far(a));
}

/** Whether a heap is the one the clue means, or one the fox does not look in. */
export const isRight = (
  { seek, hide }: HideAndSeek,
  hiding: boolean,
  turn: number,
  heap: number,
): boolean => (hiding ? !hide.looks[turn]?.includes(heap) : seek.clues[turn]?.heap === heap);

/**
 * The heaps a gust of wind takes away: half of the wrong ones still there, those the child has not
 * `seen` into first.
 */
export function blownAway(
  game: HideAndSeek,
  hiding: boolean,
  turn: number,
  gone: readonly number[] = [],
  seen: readonly number[] = [],
): number[] {
  const wrong = [...(hiding ? game.hide : game.seek).heaps.keys()].filter(
    (i) => !isRight(game, hiding, turn, i) && (hiding || !gone.includes(i)),
  );
  const news = wrong.filter((i) => !seen.includes(i));
  return [...news, ...wrong.filter((i) => seen.includes(i))].slice(0, Math.ceil(wrong.length / 2));
}

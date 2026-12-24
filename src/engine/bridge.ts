/**
 * Sild: a gap filled to the exact length with logs marked in mixed units, a trough filled the same
 * way with jugs, and a bridge that holds only so much. Pure and without words. An amount is whole
 * millimetres, grams or millilitres.
 */
import type { RngFunction } from '../types/game';
import { leastMet, nothingMet, type Rested } from './rested';
import { getRandom, randomInt, shuffle } from './rng';

export type Unit = 'mm' | 'cm' | 'm' | 'km' | 'g' | 'kg' | 't' | 'ml' | 'dl' | 'l';

const SIZE_OF: Record<Unit, number> = {
  mm: 1,
  cm: 10,
  m: 1000,
  km: 1_000_000,
  g: 1,
  kg: 1000,
  t: 1_000_000,
  ml: 1,
  dl: 100,
  l: 1000,
};

/** An amount as it is written: one number and unit, or two as in 2 m 50 cm. */
export interface Amount {
  count: number;
  unit: Unit;
}
export type Mark = readonly [Amount, ...Amount[]];

export interface Piece {
  size: number;
  mark: Mark;
}

/** What is filled to the last bit: a gap with logs, a long boardwalk with its parts, or a trough with jugs. */
export type FillPlace = 'gap' | 'boardwalk' | 'trough';

export const TRAVELLERS = [
  'hedgehog',
  'rabbit',
  'frog',
  'mouse',
  'duck',
  'snail',
  'fox',
  'rooster',
] as const;
export type Traveller = (typeof TRAVELLERS)[number];

export interface FillTask {
  kind: FillPlace;
  goal: number;
  mark: Mark;
  pieces: Piece[];
  who: Traveller;
}

export interface LoadTask {
  kind: 'load';
  /** The most the bridge holds at once. */
  goal: number;
  mark: Mark;
  /** Each animal, or with `carts` the load it pulls. */
  pieces: (Piece & { who: HerdAnimal })[];
  carts: boolean;
}

export type BridgeTask = FillTask | LoadTask;

/** From here on there are four right pieces, and a bridge may hold half a kilo. */
const HARDEST = 17;

/** How each animal may weigh, in grams: near enough to life, and easy to add. */
const WEIGHTS = {
  mouse: [20],
  frog: [50],
  hedgehog: [500, 1000],
  duck: [1000, 1500],
  owl: [1500, 2500],
  rooster: [2000, 3000],
  rabbit: [3000, 3500, 4000],
  fox: [5000, 6000, 7000],
} as const;
export type HerdAnimal = keyof typeof WEIGHTS;
export const HERD = Object.keys(WEIGHTS) as HerdAnimal[];

/** Nobody carries a log of ten thousand of anything. */
const MOST = 10_000;

interface FillRule {
  /** What every piece is a multiple of. */
  grid: number;
  /** The goal, in grids. */
  goal: readonly [least: number, most: number];
  units: readonly Unit[];
  pieces: number;
}

const only = (size: number, unit: Unit): Mark => [{ count: size / SIZE_OF[unit], unit }];

/** An amount in the largest units it fills, as 3 m 50 cm. */
export function markIn(size: number, units: readonly Unit[]): Mark {
  const mark: Amount[] = [];
  let left = size;
  for (const unit of [...units].sort((a, b) => SIZE_OF[b] - SIZE_OF[a])) {
    const count = Math.floor(left / SIZE_OF[unit]);
    if (count > 0) mark.push({ count, unit });
    left -= count * SIZE_OF[unit];
  }
  const [first = { count: 0, unit: units[0]! }, ...more] = mark;
  return [first, ...more];
}

/** The units a piece is a whole number of. */
const wholeIn = (size: number, units: readonly Unit[]): Unit[] =>
  units.filter((unit) => size % SIZE_OF[unit] === 0 && size / SIZE_OF[unit] < MOST);

/** `level` as in the pack's stages: the units a level may use come from there. */
const fillRule = (place: FillPlace, level: number, units: readonly Unit[]): FillRule => {
  const some = (...wanted: Unit[]) => wanted.filter((unit) => units.includes(unit));
  const most = level < HARDEST ? 3 : 4;
  if (place === 'boardwalk') {
    return { grid: 100_000, goal: [12, 48], units: some('km', 'm'), pieces: most };
  }
  if (place === 'trough') {
    return units.includes('dl')
      ? { grid: 100, goal: [12, 38], units: some('l', 'dl', 'ml'), pieces: 3 }
      : { grid: 500, goal: [4, 10], units: some('l', 'ml'), pieces: 2 };
  }
  // Whole metres, then halves, tenths and at last five centimetres.
  if (level <= 1) return { grid: 1000, goal: [4, 7], units: some('m', 'cm'), pieces: 2 };
  if (level <= 2) return { grid: 1000, goal: [5, 12], units: some('m', 'cm'), pieces: 2 };
  if (level <= 4) return { grid: 1000, goal: [7, 15], units: some('m', 'cm'), pieces: 3 };
  if (level <= 6) return { grid: 500, goal: [5, 12], units: some('m', 'cm'), pieces: 2 };
  if (level <= 8) return { grid: 500, goal: [9, 18], units: some('m', 'cm'), pieces: 3 };
  if (level <= 10) return { grid: 100, goal: [14, 38], units: some('m', 'cm'), pieces: 3 };
  return { grid: 50, goal: [40, 110], units: some('m', 'cm', 'mm'), pieces: most };
};

/** The same number in another unit, which looks right to who does not read the unit. */
const sameNumber = (pieces: readonly Piece[], units: readonly Unit[]): Piece[] =>
  pieces.flatMap(({ mark: [{ count, unit: own }] }) =>
    units
      .filter((unit) => unit !== own)
      .map((unit): Piece => ({ size: count * SIZE_OF[unit], mark: [{ count, unit }] })),
  );

/** Every choice of pieces that comes to exactly the goal. */
const waysTo = (pieces: readonly Piece[], goal: number): number[][] =>
  Array.from({ length: 2 ** pieces.length }, (_, some) =>
    pieces.flatMap((_piece, i) => (some & (1 << i) ? [i] : [])),
  ).filter((taken) => sumOf(pieces, taken) === goal);

function dealFill(
  place: FillPlace,
  who: Traveller,
  { grid, goal: [least, most], units, pieces: count }: FillRule,
  before: number,
  rng: RngFunction,
): FillTask {
  for (;;) {
    const whole = randomInt(least, most, rng);
    const goal = whole * grid;
    if (goal === before) continue;
    const cuts = shuffle(
      Array.from({ length: whole - 1 }, (_, i) => i + 1),
      rng,
    )
      .slice(0, count - 1)
      .sort((a, b) => a - b);
    const sizes = [...cuts, whole].map((cut, i) => (cut - (cuts[i - 1] ?? 0)) * grid);
    const right = sizes.map((size): Piece => ({
      size,
      mark: only(size, getRandom(wholeIn(size, units), rng)!),
    }));
    // All in one unit it would be only adding.
    if (new Set(right.map(({ mark }) => mark[0].unit)).size < 2) continue;
    const alike = getRandom(sameNumber(right, units), rng);
    const near = getRandom(
      sizes
        .flatMap((size) => [size - grid, size + grid])
        .filter((size) => size > 0 && size < goal && !sizes.includes(size)),
      rng,
    );
    if (!alike || !near) continue;
    const traps = [alike, { size: near, mark: only(near, getRandom(wholeIn(near, units), rng)!) }];
    const pieces = [...right, ...traps];
    // No trap helps to fill it, alone or with others.
    if (waysTo(pieces, goal).length > 1) continue;
    return {
      kind: place,
      goal,
      mark: markIn(goal, units),
      pieces: shuffle(pieces, rng),
      who,
    };
  }
}

const total = (pieces: readonly Piece[]): number => pieces.reduce((sum, { size }) => sum + size, 0);

/** How many ways there are to share the herd between two trips, and how many of them the bridge holds. */
export function waysOver({ pieces, goal }: Pick<LoadTask, 'pieces' | 'goal'>) {
  const all = total(pieces);
  let good = 0;
  let bad = 0;
  for (let some = 1; some < 2 ** pieces.length - 1; some++) {
    const one = pieces.reduce((sum, { size }, i) => sum + (some & (1 << i) ? size : 0), 0);
    if (one <= goal && all - one <= goal) good++;
    else bad++;
  }
  return { good, bad };
}

function dealLoad(level: number, carts: boolean, rng: RngFunction): LoadTask {
  const count = level <= 2 ? 4 : 5;
  const step = carts ? SIZE_OF.t / 2 : level < HARDEST ? SIZE_OF.kg : SIZE_OF.kg / 2;
  for (;;) {
    const pieces = shuffle([...HERD], rng)
      .slice(0, count)
      .map((who) => {
        const size = carts
          ? randomInt(3, 18, rng) * 50 * SIZE_OF.kg
          : getRandom([...WEIGHTS[who]], rng)!;
        const whole = wholeIn(size, carts ? ['kg'] : ['g', 'kg']);
        const mark =
          !whole.includes('kg') && size > SIZE_OF.kg && rng() < 0.5
            ? markIn(size, ['kg', 'g'])
            : only(size, getRandom(whole, rng)!);
        return { who, size, mark };
      });
    const all = total(pieces);
    const top = Math.max(...pieces.map(({ size }) => size));
    const goal = Math.ceil(Math.max(all / 2, top) / step) * step;
    if (goal >= all) continue;
    // One that fills the bridge alone goes alone, which is soon seen.
    if (top === goal && rng() < 0.6) continue;
    const { good, bad } = waysOver({ pieces, goal });
    if (good === 0 || bad <= good) continue;
    const mark = markIn(goal, carts ? ['t', 'kg'] : ['kg', 'g']);
    return { kind: 'load', goal, mark, pieces, carts };
  }
}

export const GAPS = 5;
export const LOADS = 3;

/** The round's eight tasks. */
export function dealBridges(
  level: number,
  units: readonly Unit[],
  rng: RngFunction,
  rested: Rested = nothingMet(),
): BridgeTask[] {
  return leastMet(
    () => dealRound(level, units, rng),
    (tasks) => tasks.map(bridgeName),
    rested,
  );
}

/** What the learner's memory calls a task. */
export const bridgeName = ({ kind, mark }: BridgeTask): string =>
  [kind, ...mark.map(({ count, unit }) => `${count} ${unit}`)].join(' ');

function dealRound(level: number, units: readonly Unit[], rng: RngFunction): BridgeTask[] {
  const [walks, pours, tonnes] = [units.includes('km'), units.includes('l'), units.includes('t')];
  const who = shuffle([...TRAVELLERS], rng);
  const tasks: BridgeTask[] = [];
  const fill = (place: FillPlace) => {
    const before = tasks[tasks.length - 1]?.goal ?? 0;
    const rule = fillRule(place, level, units);
    tasks.push(dealFill(place, who[tasks.length % who.length]!, rule, before, rng));
  };
  for (let i = 0; i < GAPS; i++) fill(walks && i === GAPS - 2 ? 'boardwalk' : 'gap');
  for (let i = 0; i < LOADS; i++) {
    if (pours && i === 1) fill('trough');
    else tasks.push(dealLoad(level, tonnes && i === LOADS - 1, rng));
  }
  return tasks;
}

export const sumOf = (pieces: readonly Piece[], taken: readonly number[]): number =>
  taken.reduce((sum, i) => sum + (pieces[i]?.size ?? 0), 0);

/** The pieces that come to exactly the goal, to show a child what to pick; none for a herd. */
export const fitting = ({ kind, goal, pieces }: BridgeTask): number[] =>
  kind === 'load' ? [] : (waysTo(pieces, goal)[0] ?? []);

/** Something is laid, it is not enough, and whatever is left is too much: one has to go back. */
export const isStuck = ({ kind, goal, pieces }: BridgeTask, taken: readonly number[]): boolean => {
  const left = goal - sumOf(pieces, taken);
  return (
    kind !== 'load' &&
    taken.length > 0 &&
    left > 0 &&
    pieces.every(({ size }, i) => taken.includes(i) || size > left)
  );
};

/** What the child has laid, poured or sent on the bridge, and who is over already. */
export interface Laid {
  taken: number[];
  gone: number[];
}

/** Takes one more piece, or puts it back; `over` when it is too much, `fits` when it is exactly enough. */
export function lay(task: BridgeTask, taken: number[], i: number) {
  if (taken.includes(i)) return { taken: taken.filter((one) => one !== i), comes: 'less' } as const;
  const now = [...taken, i];
  const sum = sumOf(task.pieces, now);
  if (sum > task.goal) return { taken: now, comes: 'over' } as const;
  return {
    taken: now,
    comes: sum === task.goal && task.kind !== 'load' ? 'fits' : 'more',
  } as const;
}

/** After a trip: everybody is over, the rest goes `again`, or it was the second and somebody is `left`. */
export function crossed({ pieces }: LoadTask, { taken, gone }: Laid): 'all' | 'again' | 'left' {
  if (gone.length + taken.length === pieces.length) return 'all';
  return gone.length === 0 ? 'again' : 'left';
}

/**
 * What stays after too much: a bridge without its last log, but the whole herd starts again, since
 * whoever is too heavy for the second trip was sent wrong on the first.
 */
export const mended = (task: BridgeTask, { taken }: Laid): Laid => ({
  taken: task.kind === 'load' ? [] : taken.slice(0, -1),
  gone: [],
});

/** How far the pieces taken are from the goal, in the units this task is written in. */
export function restOf(task: BridgeTask, taken: readonly number[]): Mark {
  const units = [task, ...task.pieces].flatMap(({ mark }) => mark.map(({ unit }) => unit));
  return markIn(Math.abs(task.goal - sumOf(task.pieces, taken)), [...new Set(units)]);
}

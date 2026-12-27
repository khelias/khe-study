/**
 * Laulurong: a train of eight cars whose singers follow a pattern, so a wrong one is heard as well as
 * seen. The child fills the empty cars, and later finds the one the magpie swapped. Pure and without
 * words; whatever is asked has one answer by every pattern the game knows.
 */
import type { RngFunction } from '../types/game';
import { getRandom, randomInt, shuffle } from './rng';

export const SINGERS = ['bear', 'frog', 'duck', 'owl', 'rooster', 'mouse'] as const;
export type Singer = (typeof SINGERS)[number];
export const isSinger = (id: string): id is Singer => (SINGERS as readonly string[]).includes(id);
/** A pattern as places in its row of singers: 0, 0, 1 for bear, bear, frog. */
export type Cycle = readonly number[];
export type Seats = readonly (Singer | null)[];

export const CARS = 8;
export const FILLS = 4;
export const SWAPS = 3;

export interface FillTrain {
  kind: 'fill';
  right: Singer[];
  empty: number[];
}
export interface SwapTrain {
  kind: 'swap';
  right: Singer[];
  /** The car whose singer the magpie swapped, and who sits there now. */
  bad: number;
  now: Singer;
}
export type SongTask = FillTrain | SwapTrain;

/** Who rides when a train comes: a filled one has empty cars, a swapped one is still right. */
export const seatsOf = (task: SongTask): Seats =>
  task.kind === 'fill'
    ? task.right.map((singer, i) => (task.empty.includes(i) ? null : singer))
    : task.right;

/** The seats with `who` in `car` in place of whoever was there. */
export const withSinger = <Who extends Singer | null>(
  seats: readonly Who[],
  car: number,
  who: Who,
): Who[] => seats.map((singer, i) => (i === car ? who : singer));

const tuneOf = (cycle: Cycle, singers: readonly Singer[]): Singer[] =>
  Array.from({ length: CARS }, (_, i) => singers[cycle[i % cycle.length]!]!);

/** Every tune of `cycles` that goes with who is seated, sung by `singers`. */
export function tunesFor(
  seats: Seats,
  cycles: readonly Cycle[],
  singers: readonly Singer[],
): Singer[][] {
  const found = new Map<string, Singer[]>();
  for (const cycle of cycles) {
    const parts = Math.max(...cycle) + 1;
    /** Who sings each part, as far as the seats say. */
    const cast: (Singer | undefined)[] = Array.from({ length: parts });
    const fits = seats.every((singer, i) => {
      if (!singer) return true;
      const part = cycle[i % cycle.length]!;
      cast[part] ??= singer;
      return cast[part] === singer;
    });
    const known = cast.filter(Boolean);
    if (!fits || new Set(known).size < known.length) continue;
    const add = (part: number) => {
      if (part === parts) {
        const tune = tuneOf(cycle, cast as Singer[]);
        found.set(tune.join(), tune);
        return;
      }
      if (cast[part]) return add(part + 1);
      for (const singer of singers) {
        if (cast.includes(singer)) continue;
        cast[part] = singer;
        add(part + 1);
        cast[part] = undefined;
      }
    };
    add(0);
  }
  return [...found.values()];
}

/** The cars whose singer alone can be changed to make a tune. */
export const wrongCars = (
  seats: readonly Singer[],
  cycles: readonly Cycle[],
  singers: readonly Singer[],
): number[] =>
  seats
    .map((_, i) => i)
    .filter((i) =>
      tunesFor(withSinger<Singer | null>(seats, i, null), cycles, singers).some(
        (tune) => tune[i] !== seats[i],
      ),
    );

/** How many cars are empty, and whether they may lie among the others too. */
const emptyFor = (level: number) => {
  if (level <= 2) return { count: 3, anywhere: false };
  if (level <= 4) return { count: 4, anywhere: false };
  return { count: level <= 8 ? 4 : 5, anywhere: true };
};

const cast = (cycle: Cycle, rng: RngFunction): Singer[] =>
  shuffle([...SINGERS], rng).slice(0, Math.max(...cycle) + 1);

function dealFill(level: number, cycle: Cycle, all: readonly Cycle[], rng: RngFunction): FillTrain {
  const singers = cast(cycle, rng);
  const right = tuneOf(cycle, singers);
  const { count, anywhere } = emptyFor(level);
  const cars = right.map((_, i) => i);
  for (let tries = 0; ; tries++) {
    // Ten tries, and then with one empty car less.
    const take = Math.max(2, count - Math.floor(tries / 10));
    const empty = (anywhere ? shuffle([...cars], rng).slice(0, take) : cars.slice(-take)).sort(
      (a, b) => a - b,
    );
    const train: FillTrain = { kind: 'fill', right, empty };
    if (tunesFor(seatsOf(train), all, singers).length === 1) return train;
  }
}

function dealSwap(level: number, cycle: Cycle, all: readonly Cycle[], rng: RngFunction): SwapTrain {
  for (;;) {
    const singers = cast(cycle, rng);
    const right = tuneOf(cycle, singers);
    // The first go through the pattern is left as it is while it is still being learnt.
    const bad = randomInt(level <= 8 ? cycle.length : 0, CARS - 1, rng);
    const now = getRandom(
      singers.filter((singer) => singer !== right[bad]),
      rng,
    )!;
    const seats = withSinger(right, bad, now);
    if (tunesFor(seats, all, singers).length > 0) continue;
    if (wrongCars(seats, all, SINGERS).length === 1) return { kind: 'swap', right, bad, now };
  }
}

/** The round's seven trains. `cycles` are the level's patterns, `all` every one the game knows. */
export function dealSongs(
  level: number,
  cycles: readonly Cycle[],
  all: readonly Cycle[],
  rng: RngFunction,
): SongTask[] {
  const rows: Cycle[] = [];
  while (rows.length < FILLS + SWAPS) rows.push(...shuffle([...cycles], rng));
  return rows
    .slice(0, FILLS + SWAPS)
    .map((cycle, i) =>
      i < FILLS ? dealFill(level, cycle, all, rng) : dealSwap(level, cycle, all, rng),
    );
}

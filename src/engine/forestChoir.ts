/**
 * Öine metsakoor: who calls in the dark, how their calls lie over one another, and whom the child has to
 * find. Who is about, and which voices are told apart, the game says.
 */
import type { RngFunction } from '../types/game';
import type { ForestAnimal } from './ownForest';
import { restedFirst, type Rested } from './rested';
import { shuffle } from './rng';

/** `hear`: touch all you hear; `order`: in the order they call; `silent`: by the fire one stops singing. */
export type Sort = 'hear' | 'order' | 'silent';
/** One after another, or each before the last one is done. */
export type Way = 'turn' | 'over';

export type Haunt = 'tree' | 'ground' | 'water';
export interface Voice {
  id: ForestAnimal;
  haunt: Haunt;
  /** How long it calls, in seconds. */
  seconds: number;
}

/** When one begins in each bar, in seconds. */
export interface Call {
  id: ForestAnimal;
  at: number;
}
export interface Bar {
  calls: Call[];
  /** How long it is until all begin anew. */
  long: number;
}
export interface ChoirTask {
  sort: Sort;
  /** Those in the dark and the place of each; none while the ones by the fire sing. */
  shapes: { id: ForestAnimal; spot: number }[];
  bar: Bar;
  /** Who falls silent. */
  silent?: ForestAnimal;
}

/** What stands where one may be, in the order of the picture's places (`art/choir.py`). */
export const SPOTS: readonly Haunt[] = [
  ...Array<Haunt>(4).fill('tree'),
  ...Array<Haunt>(4).fill('ground'),
  ...Array<Haunt>(3).fill('water'),
];
/** Where else one may be when its own places are taken. */
const ELSEWHERE: Readonly<Record<Haunt, readonly Haunt[]>> = {
  // A bird comes down on the grass too.
  tree: ['tree', 'ground'],
  ground: ['ground', 'water'],
  water: ['water', 'ground'],
};

/** The first half of a round is night, the second dawn. */
export const TASKS = 6;
export const isNightTask = (turn: number): boolean => turn < TASKS / 2;

interface Wish {
  sort: Sort;
  callers: number;
  way: Way;
  /** The others in the dark sound much like those who call. */
  alike?: boolean;
}
const hear = (callers: number, way: Way = 'over'): Wish => ({ sort: 'hear', callers, way });
const order = (callers: number): Wish => ({ sort: 'order', callers, way: 'turn' });
const silent = (callers: number): Wish => ({ sort: 'silent', callers, way: 'over' });
const near: Wish = { sort: 'hear', callers: 2, way: 'turn', alike: true };

/** From which level on, how many are in the dark, and the round's six tasks. */
const LADDER: readonly { from: number; shapes: number; tasks: readonly Wish[] }[] = [
  { from: 1, shapes: 3, tasks: Array<Wish>(TASKS).fill(hear(1)) },
  {
    from: 2,
    shapes: 4,
    tasks: [hear(1), hear(2, 'turn'), hear(2, 'turn'), hear(1), hear(2, 'turn'), hear(2, 'turn')],
  },
  { from: 3, shapes: 4, tasks: [hear(1), hear(2), hear(2), hear(2), hear(2), hear(2)] },
  { from: 5, shapes: 5, tasks: [hear(2), order(2), order(2), hear(2), order(2), order(3)] },
  { from: 7, shapes: 5, tasks: [hear(2), hear(2), silent(3), hear(2), order(2), silent(4)] },
  { from: 9, shapes: 6, tasks: [hear(3), hear(2), silent(3), hear(3), order(3), silent(4)] },
  { from: 11, shapes: 6, tasks: [near, hear(3), silent(4), near, hear(3), silent(4)] },
  { from: 13, shapes: 6, tasks: [near, hear(4), silent(4), hear(4), order(3), silent(5)] },
];
const stepOf = (level: number) => LADDER.filter(({ from }) => level >= from).pop() ?? LADDER[0]!;

/** Between one call and the next, and before all begin anew. */
const PAUSE = 0.45;
const REST = 1.3;
/** So much of a call is heard alone before the next one falls in. */
const ALONE = 0.55;

export function barOf(voices: readonly Omit<Voice, 'haunt'>[], way: Way): Bar {
  const calls: Call[] = [];
  let at = 0;
  let end = 0;
  for (const { id, seconds } of voices) {
    calls.push({ id, at });
    end = Math.max(end, at + seconds);
    at = way === 'turn' ? end + PAUSE : Math.max(at + seconds * ALONE, at + 0.35);
  }
  return { calls, long: end + REST };
}

export interface Forest {
  /** Who calls by night and at dawn; one may be in both. */
  night: readonly Voice[];
  dawn: readonly Voice[];
  /** Whether two are taken for one another while both call. */
  alike: (a: ForestAnimal, b: ForestAnimal) => boolean;
  /** Those a child has most likely heard before, for the first levels. */
  known: (id: ForestAnimal) => boolean;
}

/** As many of `from`, up to `count`, as can be told apart from one another; those that come first go first. */
function apart(from: readonly Voice[], count: number, alike: Forest['alike']): Voice[] {
  let best: Voice[] = [];
  const grow = (taken: Voice[], next: number): boolean => {
    if (taken.length > best.length) best = taken;
    if (taken.length === count) return true;
    for (let i = next; i < from.length; i++) {
      const one = from[i]!;
      if (taken.every(({ id }) => !alike(id, one.id)) && grow([...taken, one], i + 1)) return true;
    }
    return false;
  };
  grow([], 0);
  return best;
}

/** A place for each, its own kind first; one there is no room for is left out. */
function placed(voices: readonly Voice[], rng: RngFunction): ChoirTask['shapes'] {
  const free = shuffle(
    SPOTS.map((haunt, spot) => ({ haunt, spot })),
    rng,
  );
  return voices.flatMap(({ id, haunt }) => {
    for (const kind of ELSEWHERE[haunt]) {
      const i = free.findIndex((one) => one.haunt === kind);
      if (i >= 0) return [{ id, spot: free.splice(i, 1)[0]!.spot }];
    }
    return [];
  });
}

/** The six tasks of a round. Whoever is found stays by the fire, so nobody is sought twice. */
export function dealChoir(
  level: number,
  forest: Forest,
  rested: Rested,
  rng: RngFunction,
): ChoirTask[] {
  const { shapes, tasks } = stepOf(level);
  const byFire: Voice[] = [];
  const singsLater = tasks.some(({ sort }) => sort === 'silent');
  return tasks.map((wish, turn) => {
    if (wish.sort === 'silent') {
      const singers = apart(shuffle([...byFire], rng), wish.callers, forest.alike);
      return {
        sort: 'silent',
        shapes: [],
        bar: barOf(singers, wish.way),
        silent: singers[Math.floor(rng() * singers.length)]!.id,
      };
    }
    const about = (isNightTask(turn) ? forest.night : forest.dawn).filter(
      ({ id }) => !byFire.some((one) => one.id === id),
    );
    const fresh = restedFirst(about, ({ id }) => id, rested, rng);
    const pool =
      level < 3
        ? [...fresh].sort((a, b) => Number(forest.known(b.id)) - Number(forest.known(a.id)))
        : fresh;
    /** 1 for one taken for any of `those`. */
    const like =
      (those: readonly Voice[]) =>
      ({ id }: Voice) =>
        Number(those.some((one) => forest.alike(one.id, id)));
    // They are to sing together by the fire later on.
    const clashes = like(byFire);
    /** Where the others are to sound much like the callers, one who is like nobody comes last. */
    const lone = (one: Voice) =>
      wish.alike ? 1 - like(pool.filter((other) => other !== one))(one) : 0;
    const callers = apart(
      singsLater || wish.alike
        ? [...pool].sort((a, b) => lone(a) - lone(b) || clashes(a) - clashes(b))
        : pool,
      wish.callers,
      forest.alike,
    );
    // One is always left who does not call, or there is nothing to listen for.
    if (callers.length >= pool.length) callers.length = pool.length - 1;
    const others = pool.filter((one) => !callers.includes(one));
    const nearness = like(callers);
    const beside = shuffle(others, rng).sort((a, b) =>
      wish.alike ? nearness(b) - nearness(a) : level < 9 ? nearness(a) - nearness(b) : 0,
    );
    const hidden = placed([...callers, ...beside.slice(0, shapes - callers.length)], rng);
    const there = callers.filter(({ id }) => hidden.some((one) => one.id === id));
    byFire.push(...there);
    return { sort: wish.sort, shapes: hidden, bar: barOf(there, wish.way) };
  });
}

/** Whom a night asks for by ear. */
export const askedIn = (tasks: readonly ChoirTask[]): ForestAnimal[] => [
  ...new Set(
    tasks.flatMap(({ sort, bar }) => (sort === 'silent' ? [] : bar.calls.map(({ id }) => id))),
  ),
];

/** Everybody by the fire, each at a time of its own, for the child to put together a choir. */
export function wholeChoir(who: readonly ForestAnimal[]): Bar {
  const every = 0.62;
  return {
    calls: who.map((id, i) => ({ id, at: (i % TASKS) * every })),
    long: TASKS * every,
  };
}

/** What a learner has won in Lallipall: the stars of its tracks, the crates opened, and his hats. */
import { clamp } from '../utils/clamp';
import { isRecord } from '../utils/isRecord';

/** Lallipall's friends, in the order they come. */
export const FRIENDS = ['nunnu', 'ossu', 'liisu', 'krastu', 'muki'] as const;
export type Friend = (typeof FRIENDS)[number];
/** Whose skill he flies with. */
export type Flyer = 'lalli' | Friend;

export const HATS = [
  'none',
  'bobble',
  'goggles',
  'sauna',
  'wreath',
  'propeller',
  'antlers',
  'tophat',
  'crown',
] as const;
export type Hat = (typeof HATS)[number];

export const LEVELS = 20;
export const TRACKS_A_LEVEL = 3;
export const firstOf = (level: number): number => (level - 1) * TRACKS_A_LEVEL;
/** A crate is opened on the last track of its level. */
export const lastOf = (level: number): number => level * TRACKS_A_LEVEL - 1;

type Helper = Friend | 'frog' | 'hare' | 'moose' | 'hedgehog' | 'crane' | 'bear';
type Crate = { who: Helper; hat?: undefined } | { hat: Exclude<Hat, 'none'>; who?: undefined };
/** What is in the crate that comes after a level: the helper of the next one, or a hat where none is new. */
export const CRATES: Readonly<Partial<Record<number, Crate>>> = {
  1: { who: 'frog' },
  2: { who: 'nunnu' },
  3: { who: 'hare' },
  4: { who: 'ossu' },
  5: { hat: 'bobble' },
  6: { who: 'moose' },
  7: { who: 'liisu' },
  8: { who: 'hedgehog' },
  9: { hat: 'goggles' },
  10: { hat: 'sauna' },
  11: { who: 'krastu' },
  12: { who: 'crane' },
  13: { hat: 'wreath' },
  14: { who: 'muki' },
  15: { hat: 'propeller' },
  16: { who: 'bear' },
  17: { hat: 'antlers' },
  18: { hat: 'tophat' },
  20: { hat: 'crown' },
};
export const CRATE_LEVELS: readonly number[] = Object.keys(CRATES).map(Number);
const levelWith = (what: Helper | Hat): number =>
  CRATE_LEVELS.find((level) => (CRATES[level]!.who ?? CRATES[level]!.hat) === what)!;

/** How far a child has climbed; tracks are counted from 0. */
export interface Climb {
  /** The most stars of each cleared track. */
  won: Readonly<Record<number, number>>;
  /** Throws that did not clear a track, all times it was tried together; after enough of them it can be gone past. */
  missed: Readonly<Record<number, number>>;
  /** The levels whose crate has been opened. */
  opened: readonly number[];
  /** The tracks below this one were open from the start. */
  from: number;
  hat: Hat;
}
export const EMPTY_CLIMB: Climb = { won: {}, missed: {}, opened: [], from: 0, hat: 'none' };

export const hasHat = ({ opened }: Pick<Climb, 'opened'>, hat: Hat): boolean =>
  hat === 'none' || opened.includes(levelWith(hat));
export const hatsWon = (climb: Climb): number =>
  HATS.filter((hat) => hat !== 'none' && hasHat(climb, hat)).length;
/** The number of the track after which the hat's crate comes. */
export const trackBefore = (hat: Exclude<Hat, 'none'>): number => lastOf(levelWith(hat)) + 1;

/** He puts it on, if it is his. */
export const withHat = (climb: Climb, hat: Hat): Climb =>
  hat === climb.hat || !hasHat(climb, hat) ? climb : { ...climb, hat };
/** The crate is opened; a hat in it is on his head at once. */
export const withOpened = (climb: Climb, level: number): Climb =>
  climb.opened.includes(level)
    ? climb
    : { ...climb, opened: [...climb.opened, level], hat: CRATES[level]?.hat ?? climb.hat };

const mostOf = (a: Climb['won'], b: Climb['won']): Record<number, number> => {
  const most: Record<number, number> = { ...a };
  for (const [track, count] of Object.entries(b))
    most[Number(track)] = Math.max(most[Number(track)] ?? 0, count);
  return most;
};
/** Two climbs of one learner as one: nothing won in either is lost, and the first one's hat stays on. */
export const joinClimbs = (a: Climb, b: Climb): Climb => ({
  won: mostOf(a.won, b.won),
  missed: mostOf(a.missed, b.missed),
  opened: CRATE_LEVELS.filter((level) => a.opened.includes(level) || b.opened.includes(level)),
  from: Math.max(a.from, b.from),
  hat: a.hat,
});

/** The whole numbers kept for tracks there are, from 1 to `most`. */
const byTrack = (value: unknown, most = Infinity): Record<number, number> =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(
      (one): one is [string, number] =>
        /^\d+$/.test(one[0]) &&
        Number(one[0]) < LEVELS * TRACKS_A_LEVEL &&
        Number.isInteger(one[1]) &&
        Number(one[1]) > 0 &&
        Number(one[1]) <= most,
    ),
  );
const isHat = (value: unknown): value is Hat => HATS.includes(value as Hat);

export function normalizeClimb(value: unknown): Climb {
  const kept = isRecord(value) ? value : {};
  const opened: unknown[] = Array.isArray(kept.opened) ? kept.opened : [];
  const from = Number.isInteger(kept.from) ? (kept.from as number) : 0;
  const climb: Climb = {
    won: byTrack(kept.won, 3),
    missed: byTrack(kept.missed),
    opened: CRATE_LEVELS.filter((level) => opened.includes(level)),
    from: clamp(from, 0, firstOf(LEVELS)),
    hat: 'none',
  };
  return isHat(kept.hat) ? withHat(climb, kept.hat) : climb;
}

/**
 * What the game before the map kept (stores v19 to v22). Nothing writes it any more; it stays in the
 * profile so that the older game can come back with it.
 */
export interface BallState {
  /** The tracks cleared, each once. */
  cleared: readonly string[];
  hat: Hat;
  since?: number;
}
export type Golden = readonly string[];
export const EMPTY_BALL: BallState = { cleared: [], hat: 'none', since: 0 };
export const NO_GOLD: Golden = [];
/** Cleared tracks that brought each hat. */
const HAT_NEEDS: Readonly<Record<Hat, number>> = {
  none: 0,
  bobble: 3,
  goggles: 6,
  sauna: 10,
  wreath: 15,
  propeller: 21,
  antlers: 28,
  tophat: 36,
  crown: 45,
};

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((one) => typeof one === 'string'))] : [];
export const normalizeGolden = (value: unknown): Golden => strings(value);
export function normalizeBall(value: unknown): BallState {
  if (!isRecord(value)) return EMPTY_BALL;
  const { hat, since } = value;
  const cleared = strings(value.cleared);
  return {
    cleared,
    hat: isHat(hat) && cleared.length >= HAT_NEEDS[hat] ? hat : 'none',
    since: Number.isInteger(since) && (since as number) > 0 ? (since as number) : 0,
  };
}

/** A child who had cleared everything still has these levels ahead. */
const FURTHEST = 16;
/**
 * Where the map begins for one who played the game before it: a level further for every three tracks, up
 * to the first friend not met yet. Friends and hats that came then are out of their crates, and so are the
 * animals passed over.
 */
export function climbFromBall({ cleared, hat }: BallState): Climb {
  const met = FRIENDS.filter((friend) => cleared.includes(`friend-${friend}`));
  const next = FRIENDS.find((friend) => !met.includes(friend));
  const level = Math.min(
    1 + Math.floor(cleared.length / 3),
    next ? levelWith(next) + 1 : FURTHEST,
    FURTHEST,
  );
  const isOut = (one: number): boolean => {
    const { who, hat: worn } = CRATES[one]!;
    if (worn) return cleared.length >= HAT_NEEDS[worn];
    return FRIENDS.includes(who as Friend) ? met.includes(who as Friend) : one < level;
  };
  return { ...EMPTY_CLIMB, from: firstOf(level), opened: CRATE_LEVELS.filter(isOut), hat };
}
/** The last hat out of its crate: the draft of the map kept no other. */
export const lastHat = ({ opened }: Pick<Climb, 'opened'>): Hat =>
  [...HATS].reverse().find((hat) => hasHat({ opened }, hat))!;

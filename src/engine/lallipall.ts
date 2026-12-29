/** What a learner has won in Lallipall: the tracks cleared, the hats and friends they bring, and golden crates. */

/** Lallipall's friends, in the order they come. */
export const FRIENDS = ['nunnu', 'ossu', 'liisu', 'krastu', 'muki'] as const;
export type Friend = (typeof FRIENDS)[number];
/** Who can be thrown. */
export type Flyer = 'lalli' | Friend;
/** The track that brings a friend. */
export const bringerOf = (friend: Friend): string => `friend-${friend}`;
/** Once all have come: tracks on which the child finds out whom to throw. */
export const CHOOSING: readonly string[] = [1, 2, 3, 4, 5, 6].map((n) => `choose-${n}`);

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

/** Cleared tracks that bring each hat. */
export const HAT_NEEDS: Readonly<Record<Hat, number>> = {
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

export interface BallState {
  /** The tracks cleared, each once. */
  cleared: readonly string[];
  hat: Hat;
  /**
   * Tracks cleared in rounds, again or for the first time, since the last special one. A learner stored
   * before there were friends has none.
   */
  since?: number;
}

export const EMPTY_BALL: BallState = { cleared: [], hat: 'none', since: 0 };

export const hasHat = ({ cleared }: BallState, hat: Hat): boolean =>
  cleared.length >= HAT_NEEDS[hat];
/** How many more tracks until the hat is his. */
export const tracksTo = ({ cleared }: BallState, hat: Hat): number =>
  Math.max(0, HAT_NEEDS[hat] - cleared.length);
export const hatsWon = (ball: BallState): number =>
  HATS.filter((hat) => hat !== 'none' && hasHat(ball, hat)).length;

/** The track is cleared; the same state if it was before. */
export const withCleared = (ball: BallState, track: string): BallState =>
  ball.cleared.includes(track) ? ball : { ...ball, cleared: [...ball.cleared, track] };

/** He puts it on, if it is his. */
export const withHat = (ball: BallState, hat: Hat): BallState =>
  hat === ball.hat || !hasHat(ball, hat) ? ball : { ...ball, hat };

/** Lallipall, and the friends who have come. */
export const flyersOf = ({ cleared }: BallState): Flyer[] => [
  'lalli',
  ...FRIENDS.filter((friend) => cleared.includes(bringerOf(friend))),
];

/** Tracks cleared before a special one comes: one that brings a friend, or then one to choose on. */
const COMES_AFTER = { friend: 6, choosing: 3 };
/** A round clears so many. */
const A_ROUND = 3;
const BRINGERS = FRIENDS.map(bringerOf);
/** The special track that is next, however long it takes to come. */
const nextSpecial = ({ cleared }: BallState): { track: string; after: number } | null => {
  const missing = (tracks: readonly string[]) => tracks.find((one) => !cleared.includes(one));
  const bringer = missing(BRINGERS);
  if (bringer) return { track: bringer, after: COMES_AFTER.friend };
  const choosing = missing(CHOOSING);
  return choosing ? { track: choosing, after: COMES_AFTER.choosing } : null;
};
/** The special track this round ends with, if it is time for one. */
export function specialFor(ball: BallState): string | null {
  const next = nextSpecial(ball);
  return next && (ball.since ?? 0) >= next.after ? next.track : null;
}
/** The round was lost on this track. If it is the special one, the next round goes without it. */
export function withLostRound(ball: BallState, track: string): BallState {
  const next = nextSpecial(ball);
  return next?.track === track ? { ...ball, since: next.after - A_ROUND } : ball;
}

/** The track is cleared in a round, and the hat it brings, if it brings one, is on his head at once. */
export function clearTrack(before: BallState, track: string): { ball: BallState; hat: Hat | null } {
  const isSpecial = BRINGERS.includes(track) || CHOOSING.includes(track);
  const ball = { ...withCleared(before, track), since: isSpecial ? 0 : (before.since ?? 0) + 1 };
  const hat = HATS.find((one) => !hasHat(before, one) && hasHat(ball, one)) ?? null;
  return { ball: hat ? withHat(ball, hat) : ball, hat };
}

/** The tracks cleared with as few throws as a golden crate asks, each once. */
export type Golden = readonly string[];
export const NO_GOLD: Golden = [];
export const withGold = (golden: Golden, track: string): Golden =>
  golden.includes(track) ? golden : [...golden, track];

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((one) => typeof one === 'string'))] : [];
export const normalizeGolden = (value: unknown): Golden => strings(value);

const isHat = (value: unknown): value is Hat => HATS.includes(value as Hat);

export function normalizeBall(value: unknown): BallState {
  if (!value || typeof value !== 'object') return EMPTY_BALL;
  const { cleared, hat, since } = value as Record<string, unknown>;
  const ball: BallState = {
    cleared: strings(cleared),
    hat: 'none',
    since: Number.isInteger(since) && (since as number) > 0 ? (since as number) : 0,
  };
  return isHat(hat) ? withHat(ball, hat) : ball;
}

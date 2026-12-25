/** What a learner has won in Lallipall: the tracks cleared, the hats they bring, and golden crates. */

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
}

export const EMPTY_BALL: BallState = { cleared: [], hat: 'none' };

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

/** The track is cleared, and the hat it brings, if it brings one, is on his head at once. */
export function clearTrack(before: BallState, track: string): { ball: BallState; hat: Hat | null } {
  const ball = withCleared(before, track);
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
  const { cleared, hat } = value as Record<string, unknown>;
  const ball: BallState = { cleared: strings(cleared), hat: 'none' };
  return isHat(hat) ? withHat(ball, hat) : ball;
}

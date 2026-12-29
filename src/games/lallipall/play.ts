/** A throw as it goes on, and a game for two. */
import type { Sim, Throw } from './stage/sim';

/**
 * A throw: he waits for it (`aim`), is in the air (`fly`), waits in a frog's mouth to be pulled back once
 * more (`again`) or on a crane's bill for a tap (`swing`), has stopped the time and waits to be shown where
 * to go (`point`), and is on his way home (`back`).
 */
export type Flight = 'aim' | 'fly' | 'again' | 'swing' | 'point' | 'back';
/** He can be pulled back. */
export const isAimed = (phase: string): boolean => phase === 'aim' || phase === 'again';
const WAITS = { pull: 'again', tap: 'swing', point: 'point' } as const;
/** What he waits for in the air, as a phase. */
export const waitingFor = (waits: Sim['waits']): 'again' | 'swing' | 'point' | 'fly' =>
  waits ? WAITS[waits] : 'fly';

/** Throws each of two players has. */
export const EACH = 3;
/** Whose throw the one of this number is; they take turns, and another begins each game. */
export const sideOf = (game: number, number: number): 0 | 1 => ((game + number) % 2) as 0 | 1;
/** How many of the throws made were this side's. */
export const thrownBy = (game: number, made: number, side: number): number =>
  Array.from({ length: made }, (_, number) => sideOf(game, number)).filter((one) => one === side)
    .length;
export const winnerOf = ([green, red]: readonly [number, number]): 0 | 1 | null =>
  green === red ? null : green > red ? 0 : 1;

/** A game for two. */
export interface Match {
  phase: Flight | 'end';
  /** The place, and who began: both change from game to game. */
  game: number;
  throws: readonly Throw[];
  score: readonly [number, number];
  left: number;
}
export const freshMatch = (game: number): Match => ({
  phase: 'aim',
  game,
  throws: [],
  score: [0, 0],
  left: 0,
});
/** One more crate, or several, for whose throw the last one was. */
export function withDown(match: Match, count: number): Match['score'] {
  const by = sideOf(match.game, match.throws.length - 1);
  const [green, red] = match.score;
  return by === 0 ? [green + count, red] : [green, red + count];
}
/** The match once the crates have come to rest, with those of `all` that fell unseen counted. */
export function restedMatch(match: Match, left: number, all: number): Match {
  const [green, red] = match.score;
  return {
    ...match,
    left,
    score: withDown(match, all - left - green - red),
    phase: left > 0 && match.throws.length < EACH * 2 ? 'aim' : 'end',
  };
}

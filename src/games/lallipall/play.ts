/** A round of Lallipall as it goes on: which track, the throws made on it, and what comes after each. */
import type { Hat } from '../../engine/lallipall';
import type { Throw } from './stage/sim';

/**
 * He waits to be thrown (`aim`), is in the air (`fly`) or on his way home (`back`); then there is `joy`
 * over a cleared track, a new `hat`, or the track is `lost`.
 */
export type Phase = 'aim' | 'fly' | 'back' | 'joy' | 'hat' | 'lost';

export interface Play {
  phase: Phase;
  turn: number;
  throws: readonly Throw[];
  /** Crates that still stand. */
  left: number;
  /** The round has heard how the track ended. */
  told: boolean;
  /** The lamp shows the way past the first bounce, until the track is over. */
  past: boolean;
  /** The hat this track has brought. */
  hat: Hat | null;
  /** How many times a track was laid, which lays the field anew. */
  laid: number;
}

export const freshPlay = (turn: number, laid = 0): Play => ({
  phase: 'aim',
  turn,
  throws: [],
  left: 0,
  told: false,
  past: false,
  hat: null,
  laid,
});

/** A jump at a tick of the flight belongs to the last throw. */
export const withJump = (throws: readonly Throw[], tick: number): Throw[] =>
  throws.map((one, i) => (i === throws.length - 1 ? { ...one, jumps: [...one.jumps, tick] } : one));

/** What comes once the crates have come to rest and he is home. */
export const afterThrow = (left: number, made: number, most: number): 'joy' | 'aim' | 'lost' =>
  left === 0 ? 'joy' : made < most ? 'aim' : 'lost';

/**
 * Where a round goes on for a child who comes back to it. A throw it left in the air is played to its
 * end by laying the field with it; a track that is over and told of gives way to the next.
 */
export function goOn(kept: Play, tracks: number): Play {
  if (!kept.told) return { ...kept, laid: kept.laid + 1 };
  const cleared = kept.phase === 'joy' || kept.phase === 'hat';
  const turn = cleared ? Math.min(kept.turn + 1, tracks - 1) : kept.turn;
  // The same track again still has the way it was shown.
  return { ...freshPlay(turn, kept.laid + 1), past: !cleared && kept.past };
}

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
  phase: 'aim' | 'fly' | 'back' | 'end';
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

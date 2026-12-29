/** How a child climbs the map: the stars of a track, which tracks are open, and the crates earned. */
import {
  CRATE_LEVELS,
  CRATES,
  firstOf,
  lastOf,
  TRACKS_A_LEVEL,
  type Climb,
} from '../../engine/lallipall';
import { LADDER } from './ladder';

export type Stars = 1 | 2 | 3;

/** So many throws over what a track is made for still bring two stars. */
const TWO_STARS = 2;
/** So many throws open the next track, whatever this one is made for, so one that was open stays so when a track gets longer. */
const GOES_PAST = 7;

export const levelOf = (at: number): number => LADDER[at]!.level;
const tracksOf = (level: number): number[] =>
  Array.from({ length: TRACKS_A_LEVEL }, (_, i) => firstOf(level) + i);

/** For so many throws, on a track made for `gold` of them. */
export const starsOf = (gold: number, throws: number): Stars =>
  throws <= gold ? 3 : throws <= gold + TWO_STARS ? 2 : 1;
/** Not cleared, but the next track is open all the same: the child began further on, or has thrown so many times. */
export const isPast = ({ won, missed, from }: Climb, at: number): boolean =>
  !won[at] && (at < from || (missed[at] ?? 0) >= GOES_PAST);

const indices = LADDER.map((_, i) => i);
/** The first track the child has neither cleared nor gone past, else the first one gone past. */
export const nextOf = (climb: Climb): number | null =>
  indices.find((i) => !climb.won[i] && !isPast(climb, i)) ??
  indices.find((i) => !climb.won[i]) ??
  null;
/** Where "on" leads from a track; null when all are cleared or only this one is left. */
export const afterOf = (climb: Climb, at: number): number | null => {
  const next = nextOf(climb);
  if (next === null || !isPast(climb, next)) return next === at ? null : next;
  // Only those gone past are left, and they are open: round and round.
  const others = indices.filter((i) => !climb.won[i] && i !== at);
  return others.find((i) => i > at) ?? others[0] ?? null;
};
export const isOpen = (climb: Climb, at: number): boolean =>
  !!climb.won[at] || isPast(climb, at) || at === nextOf(climb);

/** Tracks of the level that are not cleared yet. */
export const leftIn = ({ won }: Pick<Climb, 'won'>, level: number): number =>
  tracksOf(level).filter((i) => !won[i]).length;
export type CrateState = 'closed' | 'earned' | 'open';
/** The crate at the end of a level; null for a level without one. */
export const crateOf = (climb: Climb, level: number): CrateState | null =>
  !CRATES[level]
    ? null
    : climb.opened.includes(level)
      ? 'open'
      : leftIn(climb, level) === 0
        ? 'earned'
        : 'closed';
/** The first level whose crate waits to be opened. */
export const earnedOf = (climb: Climb): number | null =>
  CRATE_LEVELS.find((level) => crateOf(climb, level) === 'earned') ?? null;

/** Where he stands on the map: by a crate that is not opened yet, since that comes first, else on the next track. */
export const standsOn = (climb: Climb): number => {
  const earned = earnedOf(climb);
  return earned === null ? (nextOf(climb) ?? LADDER.length - 1) : lastOf(earned);
};

export const starsIn = ({ won }: Pick<Climb, 'won'>): number =>
  Object.values(won).reduce((all, stars) => all + stars, 0);

export const withStars = (climb: Climb, at: number, stars: Stars): Climb =>
  (climb.won[at] ?? 0) >= stars ? climb : { ...climb, won: { ...climb.won, [at]: stars } };
export const withMiss = (climb: Climb, at: number): Climb => ({
  ...climb,
  missed: { ...climb.missed, [at]: (climb.missed[at] ?? 0) + 1 },
});

/** How a child climbs the draft ladder: the stars of a track, which tracks are open, and the crates earned. */
import type { Hat } from '../../engine/lallipall';
import { isRecord } from '../../utils/isRecord';
import { COMES, LADDER } from './ladder';

export type Stars = 1 | 2 | 3;
export interface Climb {
  /** The track the child is on. */
  at: number;
  /** The most stars of each cleared track. */
  won: Readonly<Record<number, number>>;
  /** Throws that did not clear a track, all times it was tried together; after enough of them it can be gone past. */
  missed: Readonly<Record<number, number>>;
  /** The levels whose crate has been opened. */
  opened: readonly number[];
}

export const TRACKS_A_LEVEL = 3;
/** So many throws over what a track is made for still bring two stars, and so many open the next one. */
const TWO_STARS = 2;
const GOES_PAST = 6;

export const levelOf = (at: number): number => LADDER[at]!.level;
const tracksOf = (level: number): number[] =>
  Array.from({ length: TRACKS_A_LEVEL }, (_, i) => (level - 1) * TRACKS_A_LEVEL + i);

/** For so many throws, on a track made for `gold` of them. */
export const starsOf = (gold: number, throws: number): Stars =>
  throws <= gold ? 3 : throws <= gold + TWO_STARS ? 2 : 1;
/** Not cleared after so many throws that the next track is open all the same. */
export const isPast = ({ won, missed }: Climb, at: number): boolean =>
  !won[at] && (missed[at] ?? 0) >= LADDER[at]!.track.gold + GOES_PAST;

const indices = LADDER.map((_, i) => i);
/** The first track the child has neither cleared nor gone past, else the first one gone past. */
export const nextOf = (climb: Climb): number | null =>
  indices.find((i) => !climb.won[i] && !isPast(climb, i)) ??
  indices.find((i) => !climb.won[i]) ??
  null;
/** Where "on" leads from a track; null when all are cleared or only this one is left. */
export const afterOf = (climb: Climb): number | null => {
  const next = nextOf(climb);
  if (next === null || !isPast(climb, next)) return next === climb.at ? null : next;
  // Only those gone past are left, and they are open: round and round.
  const others = indices.filter((i) => !climb.won[i] && i !== climb.at);
  return others.find((i) => i > climb.at) ?? others[0] ?? null;
};
export const isOpen = (climb: Climb, at: number): boolean =>
  !!climb.won[at] || isPast(climb, at) || at === nextOf(climb);

/** Tracks of the level that are not cleared yet. */
export const leftIn = ({ won }: Pick<Climb, 'won'>, level: number): number =>
  tracksOf(level).filter((i) => !won[i]).length;
export type CrateState = 'closed' | 'earned' | 'open';
/** The crate at the end of a level; null for a level without one. */
export const crateOf = (climb: Climb, level: number): CrateState | null =>
  !COMES[level]
    ? null
    : climb.opened.includes(level)
      ? 'open'
      : leftIn(climb, level) === 0
        ? 'earned'
        : 'closed';
/** The first level whose crate waits to be opened. */
export const earnedOf = (climb: Climb): number | null =>
  Object.keys(COMES)
    .map(Number)
    .find((level) => crateOf(climb, level) === 'earned') ?? null;
/** A crate is opened on the last track of its level. */
export const lastOf = (level: number): number => level * TRACKS_A_LEVEL - 1;

/** He wears the hat of the last crate that had one. */
export const hatOf = ({ opened }: Pick<Climb, 'opened'>): Hat =>
  [...opened]
    .sort((a, b) => b - a)
    .map((level) => COMES[level]?.hat)
    .find((hat) => hat !== undefined) ?? 'none';

export const starsIn = ({ won }: Pick<Climb, 'won'>): number =>
  Object.values(won).reduce((all, stars) => all + stars, 0);

export const withStars = (climb: Climb, stars: Stars): Climb => ({
  ...climb,
  won: { ...climb.won, [climb.at]: Math.max(climb.won[climb.at] ?? 0, stars) },
});
export const withMiss = (climb: Climb): Climb => ({
  ...climb,
  missed: { ...climb.missed, [climb.at]: (climb.missed[climb.at] ?? 0) + 1 },
});
export const withOpened = (climb: Climb, level: number): Climb =>
  climb.opened.includes(level) ? climb : { ...climb, opened: [...climb.opened, level] };

/** The whole numbers kept for tracks there are, from 1 to `most`. */
const byTrack = (value: unknown, most = Infinity): Record<number, number> =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(
      (one): one is [string, number] =>
        !!LADDER[Number(one[0])] &&
        Number.isInteger(one[1]) &&
        Number(one[1]) > 0 &&
        Number(one[1]) <= most,
    ),
  );
/** What a device has kept, also from before there were locks: a track that is closed now is left. */
export function normalizeClimb(value: unknown): Climb {
  const kept = isRecord(value) ? value : {};
  const opened: unknown[] = Array.isArray(kept.opened) ? kept.opened : [];
  const climb: Climb = {
    at: 0,
    won: byTrack(kept.won, 3),
    missed: byTrack(kept.missed),
    opened: Object.keys(COMES)
      .map(Number)
      .filter((level) => opened.includes(level)),
  };
  const at = Number(kept.at);
  return { ...climb, at: LADDER[at] && isOpen(climb, at) ? at : (nextOf(climb) ?? 0) };
}

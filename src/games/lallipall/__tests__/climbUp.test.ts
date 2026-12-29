import { describe, expect, it } from 'vitest';
import {
  afterOf,
  crateOf,
  earnedOf,
  hatOf,
  isOpen,
  isPast,
  lastOf,
  leftIn,
  levelOf,
  nextOf,
  normalizeClimb,
  starsIn,
  starsOf,
  TRACKS_A_LEVEL,
  withOpened,
  withMiss,
  withStars,
  type Climb,
} from '../climbUp';
import { BRINGS, COMES, LADDER } from '../ladder';

const NEW: Climb = { at: 0, won: {}, missed: {}, opened: [] };
const wonTo = (tracks: number) =>
  Object.fromEntries(Array.from({ length: tracks }, (_, i) => [i, 3]));
const everywhere = LADDER.map((_, i) => i);
const openOn = (climb: Climb) => everywhere.filter((at) => isOpen(climb, at));

describe('the stars of a track', () => {
  it('are three for as few throws as it is made for, two for two more, and never none', () => {
    expect([1, 2, 3, 4, 5, 6, 40].map((throws) => starsOf(2, throws))).toEqual([
      3, 3, 2, 2, 1, 1, 1,
    ]);
  });

  it('stay the best ones, and are added up', () => {
    const once = withStars(NEW, 3);
    expect(withStars(once, 1).won).toEqual({ 0: 3 });
    expect(starsIn(withStars({ ...once, at: 1 }, 2))).toBe(5);
  });
});

describe('the locks', () => {
  it('leave the first track open at the start, and one more after each cleared', () => {
    expect(openOn(NEW)).toEqual([0]);
    expect(openOn({ ...NEW, won: wonTo(4) })).toEqual([0, 1, 2, 3, 4]);
    expect(openOn({ ...NEW, won: wonTo(60) })).toEqual(everywhere);
    expect(nextOf({ ...NEW, won: wonTo(60) })).toBeNull();
  });

  it('let a child who is stuck go on, and come back to the track at the end', () => {
    // As many as it takes on a track, however often it was begun anew.
    const enough = LADDER[1]!.track.gold + 6;
    const tried = (times: number) =>
      Array.from({ length: times }).reduce<Climb>(withMiss, { ...NEW, at: 1, won: wonTo(1) });
    expect([enough - 1, enough].map((times) => isPast(tried(times), 1))).toEqual([false, true]);
    const stuck = tried(enough);
    expect(openOn(stuck)).toEqual([0, 1, 2]);
    expect(afterOf(stuck)).toBe(2);
    expect(isPast(withStars(stuck, 1), 1)).toBe(false);
    const { 1: _, ...others } = wonTo(60);
    expect(nextOf({ ...stuck, won: others })).toBe(1);
    expect(afterOf({ ...stuck, won: others })).toBeNull();
    const { 9: __, ...two } = others;
    const twice = { ...stuck, won: two, missed: { 1: enough, 9: 40 } };
    expect([1, 9].map((at) => afterOf({ ...twice, at }))).toEqual([9, 1]);
  });
});

describe('the crates', () => {
  it('come at the end of each level but the nineteenth, with a friend, an animal or a hat', () => {
    expect(BRINGS).toHaveLength(LADDER.length / TRACKS_A_LEVEL);
    for (const at of everywhere.filter((one) => one === lastOf(levelOf(one)))) {
      const crate = COMES[levelOf(at)];
      if (levelOf(at) === 19) expect(crate).toBeUndefined();
      else expect([crate?.who, crate?.hat].filter(Boolean)).toHaveLength(1);
    }
  });

  it('bring whoever plays on the next level', () => {
    for (const [level, { who }] of Object.entries(COMES).flatMap(([at, one]) =>
      one ? [[Number(at), one] as const] : [],
    )) {
      if (!who) continue;
      const { track, choice } = LADDER[lastOf(level) + 1]!;
      expect([...choice, ...track.beasts.flatMap(({ beast, gives }) => [gives, beast])]).toContain(
        who,
      );
    }
  });

  it('are earned by all three tracks, in any order, and opened once', () => {
    const two = { ...NEW, won: { 0: 1, 2: 3 } };
    expect([leftIn(two, 1), crateOf(two, 1), earnedOf(two)]).toEqual([1, 'closed', null]);
    const three = withStars({ ...two, at: 1 }, 1);
    expect([leftIn(three, 1), crateOf(three, 1), earnedOf(three)]).toEqual([0, 'earned', 1]);
    const opened = withOpened(three, 1);
    expect([crateOf(opened, 1), earnedOf(opened)]).toEqual(['open', null]);
    expect(withOpened(opened, 1)).toBe(opened);
    expect(crateOf(NEW, 19)).toBeNull();
  });

  it('give him the hat of the furthest one that had a hat', () => {
    expect(hatOf(NEW)).toBe('none');
    expect(hatOf({ opened: [1, 4] })).toBe('none');
    expect(hatOf({ opened: [9, 5, 11] })).toBe('goggles');
    expect(hatOf({ opened: [20, 5] })).toBe('crown');
  });
});

describe('what a device has kept', () => {
  it('is a new climb when there is nothing, or nothing that can be read', () => {
    for (const value of [null, undefined, 7, 'x', [], { won: null, missed: 3, opened: {} }])
      expect(normalizeClimb(value)).toEqual(NEW);
  });

  it('keeps the stars from before there were locks, and leaves a track that is closed now', () => {
    const old = { at: 30, won: { 0: 3, 1: 2, 7: 1, 12: 3 } };
    const climb = normalizeClimb(old);
    expect(climb).toEqual({ at: 2, won: old.won, missed: {}, opened: [] });
    expect(openOn(climb)).toEqual([0, 1, 2, 7, 12]);
    expect(normalizeClimb({ ...old, at: 7 }).at).toBe(7);
  });

  it('drops what no ladder has', () => {
    const odd = {
      at: -1,
      won: { 0: 9, 1: '3', 99: 3, x: 1 },
      missed: { 2: 4, 3: 1.5, 99: 2 },
      opened: [1, 19, 40],
    };
    expect(normalizeClimb(odd)).toEqual({ at: 0, won: {}, missed: { 2: 4 }, opened: [1] });
  });
});

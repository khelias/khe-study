import { describe, expect, it } from 'vitest';
import {
  climbFromBall,
  CRATE_LEVELS,
  CRATES,
  EMPTY_BALL,
  EMPTY_CLIMB,
  firstOf,
  FRIENDS,
  hasHat,
  HATS,
  hatsWon,
  joinClimbs,
  lastHat,
  lastOf,
  normalizeBall,
  normalizeClimb,
  trackBefore,
  withHat,
  withOpened,
  type BallState,
  type Climb,
} from '../lallipall';

const climb = (some: Partial<Climb>): Climb => ({ ...EMPTY_CLIMB, ...some });

describe('the hats of Lallipall', () => {
  it('come out of the crates, each on his head at once', () => {
    const one = withOpened(EMPTY_CLIMB, 5);
    expect(one).toMatchObject({ opened: [5], hat: 'bobble' });
    expect(withOpened(one, 5)).toBe(one);
    // A friend leaves him the hat he has.
    expect(withOpened(one, 7)).toMatchObject({ opened: [5, 7], hat: 'bobble' });
    expect(hatsWon(withOpened(one, 9))).toBe(2);
  });

  it('are worn only once they are won, and may be taken off', () => {
    const one = climb({ opened: [5], hat: 'bobble' });
    expect(withHat(one, 'crown')).toBe(one);
    expect(withHat(one, 'none').hat).toBe('none');
  });

  it('each have a crate after a track', () => {
    expect(trackBefore('bobble')).toBe(15);
    expect(trackBefore('crown')).toBe(60);
    const all = climb({ opened: CRATE_LEVELS });
    expect(HATS.every((hat) => hasHat(all, hat))).toBe(true);
    expect([lastHat(all), lastHat(EMPTY_CLIMB)]).toEqual(['crown', 'none']);
  });
});

describe('two climbs of one learner', () => {
  it('lose nothing as one, and the first one keeps the hat', () => {
    const here = climb({ won: { 0: 1, 1: 3 }, missed: { 2: 4 }, opened: [5], from: 6 });
    const there = climb({ won: { 0: 2 }, missed: { 2: 1, 3: 1 }, opened: [1, 5], hat: 'bobble' });
    const joined = joinClimbs(here, there);
    expect(joined).toEqual({
      won: { 0: 2, 1: 3 },
      missed: { 2: 4, 3: 1 },
      opened: [1, 5],
      from: 6,
      hat: 'none',
    });
    expect(joinClimbs(joined, there)).toEqual(joined);
  });
});

describe('a climb that was kept', () => {
  it('is a new one when there is nothing, or nothing that can be read', () => {
    for (const value of [null, undefined, 7, 'x', [], { won: null, missed: 3, opened: {} }])
      expect(normalizeClimb(value)).toEqual(EMPTY_CLIMB);
  });

  it('drops what no map has', () => {
    const odd = {
      won: { 0: 9, 1: '3', 2: 3, 99: 3, x: 1, '-1': 1 },
      missed: { 2: 4, 3: 1.5, 99: 2 },
      opened: [1, 19, 40],
      from: 900,
      hat: 'crown',
    };
    expect(normalizeClimb(odd)).toEqual({
      won: { 2: 3 },
      missed: { 2: 4 },
      opened: [1],
      from: firstOf(20),
      hat: 'none',
    });
    expect(normalizeClimb({ opened: [20], hat: 'crown', from: -3 })).toMatchObject({
      from: 0,
      hat: 'crown',
    });
  });
});

describe('who played the game before the map', () => {
  const ball = (tracks: number, friends: number, hat: BallState['hat'] = 'none'): BallState => ({
    cleared: [
      ...FRIENDS.slice(0, friends).map((friend) => `friend-${friend}`),
      ...Array.from({ length: tracks - friends }, (_, i) => `bog-${i}`),
    ],
    hat,
  });

  it('begins from the start with nothing cleared', () => {
    expect(climbFromBall(EMPTY_BALL)).toEqual(EMPTY_CLIMB);
  });

  it('begins further on for every three tracks, but no further than the next friend', () => {
    const from = (tracks: number, friends: number) => climbFromBall(ball(tracks, friends)).from;
    expect(from(3, 0)).toBe(firstOf(2));
    expect(from(12, 0)).toBe(firstOf(3));
    expect(from(12, 2)).toBe(firstOf(5));
    expect(from(27, 2)).toBe(lastOf(7) + 1);
    expect(from(59, 5)).toBe(firstOf(16));
  });

  it('has the friends, the hats and the animals already met out of their crates', () => {
    const { opened, hat } = climbFromBall(ball(12, 2, 'goggles'));
    // Frog, Nunnu, hare and Ossu, and the hats that came with 3, 6 and 10 tracks.
    expect(opened).toEqual([1, 2, 3, 4, 5, 9, 10]);
    expect(hat).toBe('goggles');
    const all = climbFromBall(ball(59, 5)).opened;
    expect(CRATE_LEVELS.filter((level) => !all.includes(level))).toEqual([16]);
    expect(CRATES[16]?.who).toBe('bear');
  });

  it('is read as it was kept', () => {
    expect(normalizeBall(null)).toEqual(EMPTY_BALL);
    expect(normalizeBall({ cleared: ['a', 'a', 3], hat: 'crown', since: -1 })).toEqual({
      cleared: ['a'],
      hat: 'none',
      since: 0,
    });
  });
});

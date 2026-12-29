import { describe, expect, it } from 'vitest';
import {
  CRATES,
  EMPTY_CLIMB,
  lastOf,
  LEVELS,
  TRACKS_A_LEVEL,
  withOpened,
  type Climb,
} from '../../../engine/lallipall';
import { en } from '../../../i18n/locales/en';
import { et } from '../../../i18n/locales/et';
import {
  afterOf,
  crateOf,
  earnedOf,
  isOpen,
  isPast,
  leftIn,
  levelOf,
  nextOf,
  standsOn,
  starsIn,
  starsOf,
  withMiss,
  withStars,
} from '../climbUp';
import { LADDER } from '../ladder';

const NEW = EMPTY_CLIMB;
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
    const once = withStars(NEW, 0, 3);
    expect(withStars(once, 0, 1)).toBe(once);
    expect(starsIn(withStars(once, 1, 2))).toBe(5);
  });
});

it('he stands on the next track, by a crate that waits, and on the last one when all are cleared', () => {
  const opened = Object.keys(CRATES).map(Number);
  expect(standsOn(NEW)).toBe(0);
  expect(standsOn({ ...NEW, won: wonTo(3) })).toBe(2);
  expect(standsOn({ ...NEW, won: wonTo(3), opened: [1] })).toBe(3);
  expect(standsOn({ ...NEW, won: wonTo(60), opened })).toBe(59);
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
    const enough = 7;
    const tried = (times: number) =>
      Array.from({ length: times }).reduce<Climb>((one) => withMiss(one, 1), {
        ...NEW,
        won: wonTo(1),
      });
    expect([enough - 1, enough].map((times) => isPast(tried(times), 1))).toEqual([false, true]);
    const stuck = tried(enough);
    expect(openOn(stuck)).toEqual([0, 1, 2]);
    expect(afterOf(stuck, 1)).toBe(2);
    expect(isPast(withStars(stuck, 1, 1), 1)).toBe(false);
    const { 1: _, ...others } = wonTo(60);
    expect(nextOf({ ...stuck, won: others })).toBe(1);
    expect(afterOf({ ...stuck, won: others }, 1)).toBeNull();
    const { 9: __, ...two } = others;
    const twice = { ...stuck, won: two, missed: { 1: enough, 9: 40 } };
    expect([1, 9].map((at) => afterOf(twice, at))).toEqual([9, 1]);
  });
});

it('a track that was gone past stays so, however many throws it is made for now', () => {
  // One throw was the least a track was made for, and six over that opened the next one.
  for (const at of everywhere) expect(isPast({ ...NEW, missed: { [at]: 1 + 6 } }, at)).toBe(true);
});

describe('a head start', () => {
  it('leaves the tracks before it open, and the child on the first one after', () => {
    const climb = { ...NEW, from: 6 };
    expect(openOn(climb)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(nextOf(climb)).toBe(6);
    expect(afterOf(withStars(climb, 6, 3), 6)).toBe(7);
    // One gone back to leads on again to where the child was.
    expect(afterOf(withStars(climb, 2, 3), 2)).toBe(6);
  });
});

describe('the crates', () => {
  it('come at the end of each level but the nineteenth, with a friend, an animal or a hat', () => {
    expect(LADDER).toHaveLength(LEVELS * TRACKS_A_LEVEL);
    for (const { games } of [et, en]) expect(games.lallipall.brings).toHaveLength(LEVELS);
    for (const at of everywhere.filter((one) => one === lastOf(levelOf(one)))) {
      const crate = CRATES[levelOf(at)];
      if (levelOf(at) === 19) expect(crate).toBeUndefined();
      else expect([crate?.who, crate?.hat].filter(Boolean)).toHaveLength(1);
    }
  });

  it('bring whoever plays on the next level', () => {
    for (const [level, { who }] of Object.entries(CRATES).flatMap(([at, one]) =>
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
    const three = withStars(two, 1, 1);
    expect([leftIn(three, 1), crateOf(three, 1), earnedOf(three)]).toEqual([0, 'earned', 1]);
    const opened = withOpened(three, 1);
    expect([crateOf(opened, 1), earnedOf(opened)]).toEqual(['open', null]);
    expect(crateOf(NEW, 19)).toBeNull();
  });
});

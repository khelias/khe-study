import { describe, expect, it } from 'vitest';
import {
  clearTrack,
  EMPTY_BALL,
  HAT_NEEDS,
  hatsWon,
  normalizeBall,
  tracksTo,
  withCleared,
  withHat,
  bringerOf,
  CHOOSING,
  flyersOf,
  FRIENDS,
  specialFor,
  withLostRound,
  type BallState,
} from '../lallipall';
import { FRIEND_TRACKS } from '../../games/lallipall/friends';
import { generateLallipall } from '../../games/lallipall/generator';
import { TRACKS } from '../../games/lallipall/tracks';

const cleared = (count: number): BallState => ({
  ...EMPTY_BALL,
  cleared: TRACKS.slice(0, count).map(({ id }) => id),
});

describe('the hats of Lallipall', () => {
  it('come with a new track, not with one cleared before', () => {
    const two = cleared(2);
    expect(clearTrack(two, TRACKS[2]!.id)).toEqual({
      ball: { ...cleared(3), hat: 'bobble', since: 1 },
      hat: 'bobble',
    });
    expect(clearTrack(two, TRACKS[1]!.id)).toEqual({
      ball: { ...two, since: 1 },
      hat: null,
    });
    expect(clearTrack(cleared(3), TRACKS[3]!.id).hat).toBeNull();
    expect(withCleared(two, TRACKS[1]!.id)).toBe(two);
  });

  it('can all be won with the tracks there are', () => {
    expect(Math.max(...Object.values(HAT_NEEDS))).toBeLessThanOrEqual(TRACKS.length);
    expect(hatsWon(cleared(TRACKS.length))).toBe(Object.keys(HAT_NEEDS).length - 1);
  });

  it('are worn only once they are won', () => {
    expect(withHat(cleared(2), 'bobble').hat).toBe('none');
    expect(withHat(cleared(3), 'bobble').hat).toBe('bobble');
    expect(tracksTo(cleared(2), 'goggles')).toBe(4);
    expect(tracksTo(cleared(9), 'goggles')).toBe(0);
  });

  it('are read from a store of any kind', () => {
    expect(normalizeBall(undefined)).toEqual(EMPTY_BALL);
    expect(normalizeBall({ cleared: 'all', hat: 7 })).toEqual(EMPTY_BALL);
    expect(normalizeBall({ cleared: ['a', 'a', 4, 'b'], hat: 'crown' })).toEqual({
      cleared: ['a', 'b'],
      hat: 'none',
      since: 0,
    });
    expect(normalizeBall({ cleared: [], hat: 'none', since: -2 }).since).toBe(0);
    const own = { ...withHat(cleared(12), 'sauna'), since: 5 };
    expect(normalizeBall(own)).toEqual(own);
  });
});

describe('the friends of Lallipall', () => {
  /** The rounds a learner plays, each won, always at this level. */
  const play = (rounds: number, ball: BallState = EMPTY_BALL) => {
    const dealt: string[][] = [];
    for (let i = 0; i < rounds; i++) {
      const problem = generateLallipall(1, () => 0.5, { ball });
      if (problem.type !== 'lallipall') throw new Error(problem.type);
      dealt.push([...problem.tracks]);
      for (const track of problem.tracks) ball = clearTrack(ball, track).ball;
    }
    return { dealt, ball };
  };
  const all = FRIENDS.map(bringerOf);

  it('have the tracks the rules name', () => {
    expect(FRIEND_TRACKS.map(({ id }) => id)).toEqual([...all, ...CHOOSING]);
    expect(FRIEND_TRACKS.map(({ brings }) => brings)).toEqual([
      ...FRIENDS,
      ...Array(6).fill(undefined),
    ]);
  });

  it('come one after two rounds without one, also to who stays at one level', () => {
    const { dealt, ball } = play(15);
    const specials = dealt.map(([, , third]) => (third!.startsWith('friend-') ? third : null));
    expect(specials).toEqual(all.flatMap((track) => [null, null, track]));
    expect(dealt.every(([first, second]) => first === 'bog-1' && second === 'ice-1')).toBe(true);
    expect(flyersOf(ball)).toEqual(['lalli', ...FRIENDS]);
  });

  it('come also to a learner stored before there were friends', () => {
    const { dealt } = play(3, { cleared: ['bog-1'], hat: 'none' });
    expect(dealt[2]![2]).toBe(all[0]);
  });

  it('are followed by a track to choose on in every second round, until all are cleared', () => {
    const { ball } = play(15);
    const { dealt } = play(14, ball);
    expect(dealt.map(([, , third]) => third)).toEqual([
      ...CHOOSING.flatMap((track) => ['beach-1', track]),
      'beach-1',
      'beach-1',
    ]);
  });

  it('are thrown only once they have come', () => {
    expect(flyersOf(cleared(9))).toEqual(['lalli']);
    expect(flyersOf({ ...EMPTY_BALL, cleared: [bringerOf('muki'), bringerOf('ossu')] })).toEqual([
      'lalli',
      'ossu',
      'muki',
    ]);
  });

  it('stay away for a round after one was lost on their track, and nobody is stuck', () => {
    for (const [ball, track] of [
      [{ ...EMPTY_BALL, since: 8 }, all[0]!],
      [{ ...EMPTY_BALL, cleared: all, since: 5 }, CHOOSING[0]!],
    ] as const) {
      expect(specialFor(ball)).toBe(track);
      const after = withLostRound(ball, track);
      expect(specialFor(after)).toBeNull();
      expect(specialFor(play(1, after).ball)).toBe(track);
      // One lost on another track changes nothing.
      expect(withLostRound(ball, 'bog-1')).toBe(ball);
    }
  });

  it('count for the hats', () => {
    expect(clearTrack(cleared(2), all[0]!).hat).toBe('bobble');
  });
});

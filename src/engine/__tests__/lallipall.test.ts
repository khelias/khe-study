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
  type BallState,
} from '../lallipall';
import { TRACKS } from '../../games/lallipall/tracks';

const cleared = (count: number): BallState => ({
  ...EMPTY_BALL,
  cleared: TRACKS.slice(0, count).map(({ id }) => id),
});

describe('the hats of Lallipall', () => {
  it('come with a new track, not with one cleared before', () => {
    const two = cleared(2);
    expect(clearTrack(two, TRACKS[2]!.id)).toEqual({
      ball: { ...cleared(3), hat: 'bobble' },
      hat: 'bobble',
    });
    expect(clearTrack(two, TRACKS[1]!.id)).toEqual({ ball: two, hat: null });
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
    });
    const own = withHat(cleared(12), 'sauna');
    expect(normalizeBall(own)).toEqual(own);
  });
});

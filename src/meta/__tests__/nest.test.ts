import { describe, expect, it } from 'vitest';
import { friendsAt, nextFriendAt } from '../nest';

describe('the nest', () => {
  it('gets a new squirrel at 60, 200, 400, 700 and 1100 nuts', () => {
    const counts = [0, 59, 60, 199, 200, 400, 700, 1099, 1100, 9000];
    expect(counts.map(friendsAt)).toEqual([0, 0, 1, 1, 2, 3, 4, 4, 5, 5]);
  });

  it('says how many bring the next one, until all have come', () => {
    expect([0, 60, 1099, 1100].map(nextFriendAt)).toEqual([60, 200, 1100, undefined]);
  });
});

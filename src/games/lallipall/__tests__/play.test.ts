import { describe, expect, it } from 'vitest';
import { freshMatch, restedMatch, sideOf, thrownBy, winnerOf } from '../play';
import { aimedBy, fullPull, pullOf } from '../pull';

describe('a game for two', () => {
  const thrown = { aim: { pull: 0.5, turn: 0 }, taps: [] };

  it('counts what fell while nobody saw, and ends with the crates or the throws', () => {
    const two = { ...freshMatch(0), throws: [thrown, thrown], score: [3, 1] as const };
    expect(restedMatch(two, 9, 15)).toMatchObject({ score: [3, 3], phase: 'aim', left: 9 });
    expect(restedMatch(two, 0, 4).phase).toBe('end');
    expect(restedMatch({ ...two, throws: Array(6).fill(thrown) }, 11, 15).phase).toBe('end');
  });

  it('goes in turns, and the other begins the next game', () => {
    expect([0, 1, 2, 3].map((number) => sideOf(0, number))).toEqual([0, 1, 0, 1]);
    expect(sideOf(1, 0)).toBe(1);
    expect([thrownBy(0, 3, 0), thrownBy(0, 3, 1)]).toEqual([2, 1]);
    expect([winnerOf([4, 2]), winnerOf([2, 4]), winnerOf([3, 3])]).toEqual([0, 1, null]);
  });
});

describe('the pull', () => {
  const HEIGHT = 844;

  it('is none for a touch or a finger that goes forward', () => {
    expect(pullOf(3, 6, HEIGHT)).toBeNull();
    expect(pullOf(0, -80, HEIGHT)).toBeNull();
  });

  it('throws the other way, harder the longer it is', () => {
    expect(pullOf(-40, 60, HEIGHT)!.turn).toBeGreaterThan(0);
    expect(pullOf(0, 60, HEIGHT)!.pull).toBeLessThan(pullOf(0, 120, HEIGHT)!.pull);
    expect(pullOf(0, fullPull(HEIGHT) + 200, HEIGHT)).toEqual({ pull: 1, turn: expect.closeTo(0) });
  });

  it('goes by the arrow keys too', () => {
    expect(aimedBy('a', null)).toBeNull();
    const up = aimedBy('ArrowUp', null)!;
    expect(up.pull).toBeGreaterThan(0.5);
    expect(aimedBy('ArrowLeft', up)!.turn).toBeLessThan(0);
    expect(aimedBy('ArrowUp', { pull: 1, turn: 0 })!.pull).toBe(1);
  });
});

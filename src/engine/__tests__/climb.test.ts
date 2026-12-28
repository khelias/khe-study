import { describe, expect, it } from 'vitest';
import { climbLevel, climbOn, startClimb, type Climb } from '../climb';
import { createRng } from '../rng';

const play = (climb: Climb, answers: readonly boolean[]) => answers.reduce(climbOn, climb);

describe('the endless game', () => {
  it('begins a level under the child, never under the first', () => {
    expect(climbLevel(startClimb(5))).toBe(4);
    expect(climbLevel(startClimb(1))).toBe(1);
  });

  it('rises with every right answer until the first slip, and then by a third', () => {
    const before = play(startClimb(5), [true, true]);
    expect(climbLevel(before)).toBe(6);
    const after = play(before, [false, true, true]);
    expect(climbLevel(after)).toBe(3);
    expect(climbLevel(climbOn(after, true))).toBe(4);
  });

  it('gives a right answer as many points as its level, and a wrong one none', () => {
    expect(play(startClimb(5), [true, true, false]).points).toBe(4 + 5);
  });

  it('stays between the first level and the last', () => {
    expect(climbLevel(play(startClimb(1), [false, false]))).toBe(1);
    expect(climbLevel(play(startClimb(20), Array<boolean>(9).fill(true)))).toBe(20);
  });

  // A child who is sure up to a level and guesses more, the further above it a task is.
  it.each([4, 8, 13])('keeps nine answers in ten right for a child of level %i', (own) => {
    const rng = createRng(own);
    let climb = startClimb(own);
    let right = 0;
    const answers = 4000;
    for (let i = 0; i < answers; i++) {
      const knows = 1 / (1 + Math.exp((climbLevel(climb) - own - 3) * 0.9));
      const isRight = rng() < knows;
      if (isRight) right++;
      climb = climbOn(climb, isRight);
    }
    expect(right / answers).toBeGreaterThan(0.87);
    expect(right / answers).toBeLessThan(0.93);
  });
});

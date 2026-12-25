import { describe, expect, it } from 'vitest';
import { frameAt } from '../alive';

const MINUTE = Array.from({ length: 1500 }, (_, i) => i * 40);
const over = (frames: number, seed: number) => MINUTE.map((t) => frameAt(frames, 'idle', seed, t));

describe('a piece at rest', () => {
  it('blinks and looks both ways, and mostly rests', () => {
    const seen = over(10, 1);
    expect(new Set(seen)).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7]));
    expect(seen.filter((frame) => frame === 0).length).toBeGreaterThan(seen.length / 2);
  });

  it('comes back to rest between two moves', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (let turn = 1; turn < 20; turn++) {
        expect(frameAt(10, 'idle', seed, turn * 2600 - 1)).toBe(0);
        expect(frameAt(10, 'idle', seed, turn * 2600)).toBe(0);
      }
    }
  });

  it('does not move together with another', () => {
    const [one, other] = [over(10, 1), over(10, 2)];
    const both = one.filter((frame, i) => frame === 1 && other[i] === 1);
    expect(both.length).toBeLessThan(one.filter((frame) => frame === 1).length / 2);
  });

  it('only blinks when it has no more than two frames', () => {
    expect(new Set(over(2, 3))).toEqual(new Set([0, 1]));
  });
});

describe('the other acts', () => {
  it('sings three notes and rests again', () => {
    expect(frameAt(10, 'sing', 1, 0)).toBe(8);
    expect(frameAt(10, 'sing', 1, 200)).toBe(9);
    expect(frameAt(10, 'sing', 1, 599)).toBe(0);
    expect(frameAt(10, 'sing', 1, 1400)).toBe(9);
    expect(MINUTE.filter((t) => t >= 1800 && frameAt(10, 'sing', 1, t) > 7)).toEqual([]);
  });

  it('walks through all eight steps, over and over', () => {
    const steps = Array.from({ length: 16 }, (_, i) => frameAt(8, 'idle', 1, i * 80));
    expect(steps).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it('is sorry with the one face for it, and only at rest without it', () => {
    expect(new Set(MINUTE.map((t) => frameAt(11, 'sorry', 1, t)))).toEqual(new Set([10]));
    expect(frameAt(10, 'sorry', 1, 5000)).toBe(0);
  });

  it('sleeps with its eyes shut and stands still', () => {
    expect(frameAt(10, 'sleep', 1, 5000)).toBe(1);
    // Who will sleep where it goes still walks there.
    expect(frameAt(8, 'sleep', 1, 240)).toBe(3);
    expect(MINUTE.every((t) => frameAt(8, 'stand', 1, t) === 0)).toBe(true);
    expect(frameAt(1, 'idle', 1, 300)).toBe(0);
  });
});

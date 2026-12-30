import { describe, expect, it } from 'vitest';
import {
  BITES_AT,
  cellOf,
  frameAt,
  goesBy,
  goingAt,
  heldAt,
  MEAL_MS,
  risingAt,
  stridesOf,
  stripOf,
  type Act,
} from '../alive';

const MINUTE = Array.from({ length: 1500 }, (_, i) => i * 40);
const over = (frames: number, seed: number) =>
  MINUTE.map((t) => frameAt({ frames }, 'idle', seed, t));

describe('Lallipall at rest', () => {
  it('blinks and looks both ways, and mostly rests', () => {
    const seen = over(11, 1);
    expect(new Set(seen)).toEqual(new Set([0, 1, 2, 3, 4, 5, 6, 7]));
    expect(seen.filter((frame) => frame === 0).length).toBeGreaterThan(seen.length / 2);
  });

  it('comes back to rest between two moves', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (let turn = 1; turn < 20; turn++) {
        expect(frameAt({ frames: 11 }, 'idle', seed, turn * 2600 - 1)).toBe(0);
        expect(frameAt({ frames: 11 }, 'idle', seed, turn * 2600)).toBe(0);
      }
    }
  });

  it('does not move together with another', () => {
    const [one, other] = [over(11, 1), over(11, 2)];
    const both = one.filter((frame, i) => frame === 1 && other[i] === 1);
    expect(both.length).toBeLessThan(one.filter((frame) => frame === 1).length / 2);
  });

  it('does not move together with another of a grid either', () => {
    const moves = (seed: number) => MINUTE.map((t) => frameAt(RESTS, 'idle', seed, t) !== 0);
    const [one, other] = [moves(1), moves(2)];
    expect(one.filter(Boolean).length).toBeGreaterThan(0);
    const both = one.filter((moving, i) => moving && other[i]).length;
    expect(both).toBeLessThan(one.filter(Boolean).length * 0.75);
  });
});

describe('his other acts', () => {
  it('sings three notes and rests again', () => {
    expect(frameAt({ frames: 11 }, 'sing', 1, 0)).toBe(8);
    expect(frameAt({ frames: 11 }, 'sing', 1, 200)).toBe(9);
    expect(frameAt({ frames: 11 }, 'sing', 1, 599)).toBe(0);
    expect(frameAt({ frames: 11 }, 'sing', 1, 1400)).toBe(9);
    expect(MINUTE.filter((t) => t >= 1800 && frameAt({ frames: 11 }, 'sing', 1, t) > 7)).toEqual(
      [],
    );
  });

  it('is sorry with the one face for it', () => {
    expect(new Set(MINUTE.map((t) => frameAt({ frames: 11 }, 'sorry', 1, t)))).toEqual(
      new Set([10]),
    );
  });

  it('sleeps with its eyes shut and stands still', () => {
    expect(frameAt({ frames: 11 }, 'sleep', 1, 5000)).toBe(1);
    expect(frameAt({ frames: 11 }, 'stand', 1, 5000)).toBe(0);
    expect(frameAt({ frames: 1 }, 'idle', 1, 300)).toBe(0);
  });
});

const RESTS = { frames: 24, columns: 6 };
const WALKS = { frames: 20, columns: 5, goes: 100, rises: 4, wide: 200 };
const FLIES = { frames: 16, columns: 4, goes: 0, rises: 0 };

describe('an animal on joints', () => {
  it('reads its grid from its box, and a row or a still from a shorter one', () => {
    expect(stripOf([0, 0, 200, 90, 20, 5, 100, 4])).toEqual(WALKS);
    expect(stripOf([0, 0, 200, 90, 24, 6])).toMatchObject(RESTS);
    expect(stripOf([0, 0, 200, 90, 11])).toEqual({ frames: 11 });
    expect(stripOf([0, 0, 200, 90])).toEqual({ frames: 1 });
    expect(goesBy(stripOf([0, 0, 200, 90, 24, 6]))).toBe(false);
    expect(goesBy(FLIES)).toBe(true);
  });

  it('does all it can at rest but call, and mostly rests', () => {
    const seen = MINUTE.concat(MINUTE.map((t) => t + 60_000)).map((t) =>
      frameAt(RESTS, 'idle', 1, t),
    );
    expect(new Set(seen)).toEqual(new Set([...Array(11).keys(), 16, 17, 18, 19, 20, 21, 22, 23]));
    expect(seen.filter((frame) => frame === 0).length).toBeGreaterThan(seen.length / 2);
  });

  it('comes back to rest after each act, and goes frame by frame to a look and back', () => {
    for (let seed = 0; seed < 50; seed++) {
      for (let turn = 1; turn < 20; turn++) {
        expect(frameAt(RESTS, 'idle', seed, turn * 2600 - 1)).toBe(0);
        expect(frameAt(RESTS, 'idle', seed, turn * 2600)).toBe(0);
      }
      let last = 0;
      for (const t of MINUTE) {
        const frame = frameAt(RESTS, 'idle', seed, t);
        const apart = Math.abs(frame - last);
        const ends = [0, 1, 3, 7, 16, 19, 23];
        expect(apart <= 1 || (ends.includes(frame) && ends.includes(last))).toBe(true);
        last = frame;
      }
    }
  });

  it('calls with a breath first, sleeps and stands', () => {
    expect(frameAt(RESTS, 'sing', 1, 0)).toBe(11);
    expect(frameAt(RESTS, 'sing', 1, 150)).toBe(13);
    expect(frameAt(RESTS, 'sing', 1, 599)).toBe(0);
    expect(frameAt(RESTS, 'sleep', 1, 5000)).toBe(2);
    expect(frameAt(RESTS, 'stand', 1, 5000)).toBe(0);
    expect(frameAt(RESTS, 'sorry', 1, 5000)).toBe(0);
    expect(frameAt(WALKS, 'stand', 1, 5000)).toBe(4);
    // Who will sleep where it goes still walks there.
    expect(frameAt(WALKS, 'sleep', 1, 26)).toBe(4);
    expect(frameAt(WALKS, 'sleep', 1, 40)).toBe(5);
  });

  it('gets up before the first step, and sits down the same way', () => {
    expect([0, 40, 80, 120, 160].map((ms) => risingAt(WALKS, ms))).toEqual([0, 1, 2, 3, null]);
    expect([0, 40, 80, 120, 160].map((ms) => risingAt(WALKS, ms, true))).toEqual([
      3,
      2,
      1,
      0,
      null,
    ]);
    expect(risingAt(FLIES, 0)).toBeNull();
  });

  it('finds a frame in its grid', () => {
    expect(cellOf(WALKS, 7)).toEqual({ column: 2, row: 1, across: 5, down: 4 });
    expect(cellOf({ frames: 11 }, 7)).toEqual({ column: 7, row: 0, across: 11, down: 1 });
  });

  it('turns the stride by the way it has come', () => {
    expect(goingAt(WALKS, 0, 0)).toBe(4);
    expect(goingAt(WALKS, 0, 0.5)).toBe(12);
    expect(goingAt(WALKS, 0, 3)).toBe(4);
    expect(goingAt(WALKS, 40, 0)).toBe(5);
    // Wings beat faster than legs go.
    expect(goingAt(FLIES, 104, 0)).toBe(4);
  });

  it('chews while it eats, and after a taste rests again', () => {
    const meal = (act: Act, from: number) =>
      new Set(MINUTE.slice(0, 25).map((t) => frameAt(RESTS, act, 1, from + t)));
    expect(meal('eat', 0)).toEqual(new Set([15, 0]));
    expect(meal('eat', 9000)).toEqual(new Set([15, 0]));
    expect(meal('taste', 0)).toEqual(new Set([15, 0]));
    expect(meal('taste', 3000)).not.toContain(15);
  });

  it('takes its food up, bites it three times with an open mouth before each, and is at rest again', () => {
    const EATS = { frames: 12, columns: 6 };
    const at = (t: number) => frameAt(EATS, 'meal', 1, t);
    expect(at(0)).toBe(0);
    expect(at(MEAL_MS - 1)).toBe(0);
    expect(at(MEAL_MS + 5000)).toBe(0);
    expect(BITES_AT).toHaveLength(3);
    for (const bite of BITES_AT) {
      expect(at(bite - 1)).toBe(5);
      expect(at(bite)).toBe(6);
      expect(bite).toBeLessThan(MEAL_MS);
    }
    const seen = new Set(Array.from({ length: MEAL_MS / 20 }, (_, i) => at(i * 20)));
    expect(seen.size).toBe(12);
    // For whoever asks for less motion it holds its food.
    expect(heldAt(EATS, 'meal')).toBe(3);
    expect(heldAt(EATS, 'idle')).toBe(0);
  });

  it('takes strides as long as its way, never so few that it hangs nor so many that they blur', () => {
    expect(stridesOf(50, 100, 200)).toBe(0.5);
    expect(stridesOf(0, 100, 1000)).toBe(0.7);
    expect(stridesOf(9000, 100, 1000)).toBe(5);
  });
});

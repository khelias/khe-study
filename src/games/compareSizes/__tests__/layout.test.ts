import { describe, expect, it } from 'vitest';
import {
  BUTTON,
  faceOf,
  hoardNut,
  layRace,
  magpieAt,
  nutsShown,
  nutsToOne,
  pileNuts,
} from '../layout';

const BAR = 60;
const PROMPT = 50;
const screens = [
  [320, 568],
  [390, 664],
  [390, 844],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1480, 924],
] as const;
const lay = (width: number, height: number) =>
  layRace({ width, height }, { left: 0, top: BAR, width, height: height - BAR });

describe('layRace', () => {
  it.each(screens)('has both heaps apart and whole on a %i by %i screen', (width, height) => {
    const { stumps, unit, squirrel, hoards } = lay(width, height);
    const half = 79 * unit;
    expect(stumps.left.x - half).toBeGreaterThanOrEqual(0);
    expect(stumps.right.x + half).toBeLessThanOrEqual(width);
    expect(stumps.right.x - stumps.left.x).toBeGreaterThan(2 * half);
    // The highest heap stays under the prompt, and the button under the squirrel on the screen.
    const top = Math.min(...pileNuts(12).map((nut) => nut.y)) - 34;
    expect(faceOf(stumps.left, unit).y + top * unit).toBeGreaterThan(BAR + PROMPT);
    expect(squirrel.y).toBeLessThanOrEqual(hoards.floor);
    expect(hoards.floor + BUTTON).toBeLessThanOrEqual(height);
  });

  it.each(screens)('counts the hoards under the prompt on a %i by %i screen', (width, height) => {
    const layout = lay(width, height);
    expect(hoardNut(layout, 'left', 29).y - layout.hoards.nut).toBeGreaterThan(BAR + PROMPT);
    expect(hoardNut(layout, 'left', 0).x).toBeGreaterThan(0);
    expect(hoardNut(layout, 'right', 2).x + layout.hoards.nut).toBeLessThan(width);
  });
});

describe('magpieAt', () => {
  it('shows only late which heap it is after, and ends over it', () => {
    const layout = lay(390, 844);
    for (const part of [0, 0.3, 0.6]) {
      expect(magpieAt(layout, 'left', part, false)).toEqual(magpieAt(layout, 'right', part, false));
    }
    expect(magpieAt(layout, 'left', 1, false).x).toBeCloseTo(layout.stumps.left.x);
    expect(magpieAt(layout, null, 1, false).x).toBeCloseTo(195);
    expect(magpieAt(layout, 'left', 3, false)).toEqual(magpieAt(layout, 'left', 1, false));
  });

  it('waits without swaying for less motion', () => {
    const layout = lay(390, 844);
    expect(magpieAt(layout, 'left', 0.2, false).x).not.toBeCloseTo(layout.home.x);
    expect(magpieAt(layout, 'left', 0.2, true)).toMatchObject(layout.home);
    expect(magpieAt(layout, 'left', 1, true)).toEqual(magpieAt(layout, 'left', 1, false));
  });
});

describe('a heap', () => {
  const pair = (left: number, right: number, sum = false) => ({
    left,
    right,
    faces: [sum ? '5 + 5' : null, null] as [string | null, string | null],
    long: 1,
  });

  it('has as many nuts as it says, as long as they can be counted', () => {
    for (let n = 1; n <= 12; n++) expect(pileNuts(n)).toHaveLength(n);
    expect(nutsShown(pair(7, 12), 'left')).toBe(7);
  });

  it('gives nothing away by its size when a number or a sum is what counts', () => {
    for (const heaps of [pair(13, 12), pair(10, 9, true)]) {
      expect(nutsShown(heaps, 'left')).toBe(nutsShown(heaps, 'right'));
    }
    for (const task of ['13 − 5', '2 × 4']) {
      const heaps = { ...pair(8, 6), faces: [task, '6'] as [string, string] };
      expect(nutsShown(heaps, 'left')).toBe(nutsShown(heaps, 'right'));
    }
  });

  it('has a counted nut stand for more when the hoard would not fit', () => {
    expect(nutsToOne(30)).toBe(1);
    expect(nutsToOne(31)).toBe(2);
    expect(nutsToOne(600)).toBe(20);
  });
});

import { describe, expect, it } from 'vitest';
import type { Hiding } from '../../../engine/hideAndSeek';
import { buttonOf, foxAt, foxFacing, layMeadow, leapAt, leaperFacing, spotOf } from '../layout';

const lay = (width: number, height: number, left = 0) =>
  layMeadow({ width: width + 2 * left, height }, { left, top: 60, width, height: height - 60 });

describe('layMeadow', () => {
  it('keeps the squirrel and the heaps on the screen, clear of a notch', () => {
    const layout = lay(744, 390, 50);
    const spot = spotOf(layout, { thing: 'tree', way: 'under' });
    expect(spot.x).toBeGreaterThan(50 + 22);
    expect(layout.home.y).toBeLessThan(390);
    const { left, top, scale } = layout.clearing;
    expect(left).toBeLessThanOrEqual(0);
    expect(top).toBeLessThanOrEqual(0);
    expect(top + 1400 * scale).toBeGreaterThanOrEqual(390);
  });

  it('gives a finger 44 pixels on a small screen too', () => {
    const { unit } = lay(844, 390);
    const { width, height } = buttonOf({ x: 100, y: 100 }, unit);
    expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  });

  it('lays a heap behind a thing under it, and one before it over it', () => {
    const layout = lay(390, 844);
    const rock = Math.round(layout.meadow.things.rock.y);
    expect(spotOf(layout, { thing: 'rock', way: 'behind' }).z).toBeLessThan(rock);
    expect(spotOf(layout, { thing: 'rock', way: 'front' }).z).toBeGreaterThan(rock);
  });
});

describe('the ways', () => {
  const layout = lay(390, 844);
  const path: Hiding[] = [
    { thing: 'house', way: 'front' },
    { thing: 'tree', way: 'under' },
  ];

  it('takes the squirrel from its place into the heap', () => {
    const to = spotOf(layout, path[0]!);
    expect(leapAt(layout, to, 0)).toMatchObject({ ...layout.home, scale: 1 });
    expect(leapAt(layout, to, 1).x).toBeCloseTo(to.x);
    expect(leapAt(layout, to, 1).y).toBeCloseTo(to.y);
    const { home } = layout;
    expect(leaperFacing(home, { ...home, x: home.x + 9 })).toBe('squirrel-happy-right');
    expect(leaperFacing(home, { ...home, x: home.x - 9 })).toBe('squirrel-happy');
  });

  it('brings the fox in from the left, and looks where it goes', () => {
    expect(foxAt(layout, path, 0, 0).x).toBeLessThan(-100);
    expect(foxAt(layout, path, 0, 1)).toMatchObject({ right: true });
    const back = foxAt(layout, path, 1, 1);
    expect(back.right).toBe(false);
    expect(foxFacing(foxAt(layout, path, 0, 1), true)).toBe('fox-walk-right');
    expect(foxFacing(foxAt(layout, path, 0, 1), false)).toBe('fox-right');
    expect(foxFacing(back, true)).toBe('fox-walk');
    expect(foxFacing(back, false)).toBe('fox');
    expect(back.x).toBeGreaterThan(spotOf(layout, path[1]!).x);
    expect(foxAt(layout, path, 1, 0).x).toBeCloseTo(foxAt(layout, path, 0, 1).x);
  });
});

import { describe, expect, it } from 'vitest';
import { layDuel, magpieAt, perchAt, tradeAt } from '../layout';

const BAR = 60;
const lay = (width: number, height: number, count: number) =>
  layDuel({ width, height }, { left: 0, top: BAR, width, height: height - BAR }, count);
const SCREENS = [
  [320, 568],
  [390, 664],
  [390, 844],
  [800, 780],
  [820, 1180],
  [844, 390],
  [1024, 768],
  [1480, 924],
] as const;
const CASES = SCREENS.flatMap(([w, h]) => [12, 16, 20].map((count) => [w, h, count] as const));

describe('the heaps on a screen', () => {
  it.each(CASES)('has room for each at %i by %i with %i heaps', (w, h, count) => {
    const { heaps, cell, players, piles, mini } = lay(w, h, count);
    expect(heaps).toHaveLength(count);
    expect(cell).toBeGreaterThanOrEqual(48);
    heaps.forEach(({ x, y }, i) => {
      expect(x - cell * 0.42).toBeGreaterThanOrEqual(0);
      expect(x + cell * 0.42).toBeLessThanOrEqual(w);
      // A sign stands this high, under the prompt's first line at least.
      expect(y - cell * 0.95).toBeGreaterThan(BAR + 40);
      expect(y + cell * 0.2).toBeLessThan(h);
      for (const other of heaps.slice(0, i)) {
        expect(Math.hypot(x - other.x, y - other.y)).toBeGreaterThan(cell * 0.8);
      }
      for (const player of Object.values(players)) {
        const aside = Math.abs(x - player.x) - cell * 0.4 - 30 * player.size;
        const under = player.y - 72 * player.size - (y + cell * 0.2);
        expect(Math.max(aside, under)).toBeGreaterThan(-6);
      }
    });
    for (const pile of Object.values(piles)) {
      expect(pile).toHaveLength(count / 2);
      for (const { x, y } of pile) {
        expect(x - mini / 2).toBeGreaterThanOrEqual(0);
        expect(x + mini / 2).toBeLessThanOrEqual(w);
        expect(y).toBeLessThan(h);
      }
    }
    // The two piles stay on their own sides.
    expect(Math.max(...piles.child.map(({ x }) => x)) + mini / 2).toBeLessThanOrEqual(w / 2);
    expect(Math.min(...piles.magpie.map(({ x }) => x)) - mini / 2).toBeGreaterThanOrEqual(w / 2);
  });

  it('has the magpie look where it flies, and at the heaps from home', () => {
    const layout = lay(390, 844, 12);
    expect(magpieAt(layout, 'home', 'home', 1)).toMatchObject({ left: true });
    expect(magpieAt(layout, 'home', 3, 0.5)).toMatchObject({ left: true });
    expect(magpieAt(layout, 3, 'home', 0.5)).toMatchObject({ left: false });
    expect(magpieAt(layout, 0, 1, 0.5)).toMatchObject({ left: false });
    const there = magpieAt(layout, 'home', 4, 1);
    expect(there.x).toBeCloseTo(perchAt(layout, 4).x);
    expect(there.y).toBeCloseTo(perchAt(layout, 4).y);
  });

  it('takes two swapped heaps to each other’s places, past each other', () => {
    const layout = lay(1024, 768, 16);
    const [a, b] = [layout.heaps[0]!, layout.heaps[6]!];
    const at = (share: number) => {
      const [one, other] = [tradeAt(layout, 0, 6, share), tradeAt(layout, 6, 0, share)];
      return [
        { x: a.x + one.x, y: a.y + one.y },
        { x: b.x + other.x, y: b.y + other.y },
      ] as const;
    };
    expect(at(0)[0].x).toBeCloseTo(a.x);
    expect(at(1)[0].x).toBeCloseTo(b.x);
    expect(at(1)[1].y).toBeCloseTo(a.y);
    const [one, other] = at(0.5);
    expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(layout.cell * 0.9);
  });
});

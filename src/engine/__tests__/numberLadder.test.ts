import { describe, expect, it } from 'vitest';
import { crossesTen, factsAt, pairsOf, sumBandAt, tablesAt } from '../numberLadder';

const known = { correct: 5, attempts: 5, avgResponseMs: 0, lastSeen: 0 };

describe('numberLadder', () => {
  it('goes from sums to five to the hard ones over a ten', () => {
    const sums = (level: number) => pairsOf(sumBandAt(20, level)).map(([a, b]) => a + b);
    expect(Math.max(...sums(1))).toBe(5);
    expect(Math.min(...sums(3))).toBe(6);
    expect(Math.max(...sums(3))).toBe(10);
    expect(pairsOf(sumBandAt(20, 5)).some(crossesTen)).toBe(false);
    expect(pairsOf(sumBandAt(20, 13)).every(crossesTen)).toBe(true);
    expect(pairsOf(sumBandAt(20, 17)).every(([a, b]) => Math.min(a, b) > 4)).toBe(true);
  });

  it('goes to a hundred by tens, then ones, then two digits, each without and with a ten crossed', () => {
    const at = (level: number) => pairsOf(sumBandAt(100, level));
    expect(at(1).every(([a, b]) => a % 10 === 0 && b % 10 === 0)).toBe(true);
    expect(at(5).some(crossesTen)).toBe(false);
    expect(at(9).every((p) => crossesTen(p) && Math.min(...p) < 10)).toBe(true);
    expect(at(13).every((p) => !crossesTen(p) && Math.min(...p) > 10)).toBe(true);
    expect(at(17).every((p) => crossesTen(p) && Math.min(...p) > 10)).toBe(true);
    for (let level = 1; level <= 20; level++)
      for (const within of [20, 100] as const) {
        const pairs = pairsOf(sumBandAt(within, level));
        expect(pairs.length, `${within} at ${level}`).toBeGreaterThan(9);
        expect(Math.max(...pairs.map(([a, b]) => a + b))).toBeLessThanOrEqual(within);
      }
  });

  it('opens the times tables one after another', () => {
    expect(tablesAt(5, 1)).toEqual([[2]]);
    expect(tablesAt(10, 20).flat()).toEqual([2, 10, 5, 3, 4, 6, 9, 7, 8]);
    expect(factsAt(5, 1)).toHaveLength(9);
    // All 45 products of 2 to 10 once, each once.
    expect(factsAt(10, 17)).toHaveLength(45);
  });

  it('leaves out an earlier fact once it is known, and keeps the newest', () => {
    const facts = factsAt(10, 17, { '2x3': known, '7x8': known });
    expect(facts).not.toContainEqual([2, 3]);
    expect(facts).toContainEqual([7, 8]);
    expect(factsAt(10, 17, { '2x3': { ...known, attempts: 9 } })).toContainEqual([2, 3]);
  });
});

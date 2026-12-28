import { describe, expect, it } from 'vitest';
import { setsOff, smooth } from '../smooth';

const PARTS = Array.from({ length: 101 }, (_, i) => i / 100);

describe.each([
  ['setsOff', setsOff],
  ['smooth', smooth],
])('%s', (_, way) => {
  it('goes from 0 to 1 without a jump or a step back', () => {
    expect(way(-1)).toBe(0);
    expect(way(0)).toBe(0);
    expect(way(1)).toBeCloseTo(1);
    expect(way(2)).toBeCloseTo(1);
    for (const [i, part] of PARTS.entries()) {
      if (i === 0) continue;
      const step = way(part) - way(PARTS[i - 1]!);
      expect(step).toBeGreaterThan(0);
      expect(step).toBeLessThan(0.016);
    }
  });
});

it('one that sets off keeps its pace to the end', () => {
  expect(setsOff(1) - setsOff(0.9)).toBeCloseTo(setsOff(0.6) - setsOff(0.5));
});

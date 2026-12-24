import { describe, expect, it } from 'vitest';
import { getPackItems } from '../../curriculum';
import {
  MATH_COMPARE_NUMBERS_PACK,
  getCompareNumberStage,
  type CompareNumberStageItem,
} from '../../curriculum/packs/math/compare_numbers';
import {
  PAIRS,
  answerOf,
  dealPairs,
  firstFlight,
  nextFlight,
  pairOf,
  shareOut,
  type NutPair,
} from '../magpieRace';
import { metBefore } from '../../test/metBefore';
import { createRng } from '../rng';
import { dealt } from './dealt';

const stageAt = (level: number) =>
  getCompareNumberStage(getPackItems<CompareNumberStageItem>(MATH_COMPARE_NUMBERS_PACK.id), level);
const deals = dealt((level, rng) => dealPairs(level, stageAt(level), rng));
const pair = (left: number, right: number): NutPair => ({
  left,
  right,
  faces: [null, null],
  long: 1,
});
const worth = (face: string): number => {
  const [a = 0, b = 0] = face.split(/ [+−×] /).map(Number);
  return face.includes('+') ? a + b : face.includes('−') ? a - b : face.includes('×') ? a * b : a;
};

describe('faster than the magpie', () => {
  it('deals pairs within the stage, as far apart as it says', () => {
    deals((pairs, level) => {
      const stage = stageAt(level);
      expect(pairs.length).toBeGreaterThan(PAIRS);
      for (const { left, right } of pairs) {
        expect(Math.min(left, right)).toBeGreaterThanOrEqual(1);
        expect(Math.max(left, right)).toBeLessThanOrEqual(stage.maxValue);
        if (left !== right)
          expect(Math.abs(left - right)).toBeGreaterThanOrEqual(stage.minDifference);
      }
    });
  });

  it('has equal heaps only where the child can say so', () => {
    let equal = 0;
    deals((pairs, level) => {
      const even = pairs.filter((one) => answerOf(one) === 'equal').length;
      if (!stageAt(level).symbolOptions.includes('equal')) expect(even).toBe(0);
      equal += even;
    });
    expect(equal).toBeGreaterThan(1000);
  });

  it('deals equal heaps as often to a child who has met them all', () => {
    const stage = { maxValue: 10, minDifference: 1, equalChance: 0.2, showNumbers: true };
    const all = Array.from({ length: 10 }, (_, i) => `${i + 1} | ${i + 1}`);
    const equal = Array.from({ length: 60 }, (_, i) =>
      dealPairs(6, stage, createRng((i + 1) * 7919), metBefore(...all)),
    )
      .flat()
      .filter(({ left, right }) => left === right).length;
    expect(equal / (60 * 14)).toBeGreaterThan(0.12);
  });

  it('never deals the same two heaps twice in a row', () => {
    deals((pairs) => {
      pairs.slice(1).forEach((one, i) => {
        expect([one.left, one.right]).not.toEqual([pairs[i]?.left, pairs[i]?.right]);
      });
    });
  });

  it('shows what the heap holds: nuts to count, a number, and a sum in every third from level 10', () => {
    deals((pairs, level) => {
      pairs.forEach(({ left, right, faces }, i) => {
        faces.forEach((face, side) => {
          if (face === null) return expect(level).toBeLessThan(4);
          return expect(worth(face)).toBe(side ? right : left);
        });
        const sums = faces.filter((face) => /[+−×]/.test(face ?? '')).length;
        if (level < 10 || i % 3 !== 2) expect(sums).toBe(0);
        else {
          expect(sums).toBeGreaterThanOrEqual(1);
          expect(Math.max(left, right)).toBeLessThanOrEqual(level < 16 ? 20 : 100);
        }
        // Differences from 14 and products from 18, not before.
        if (level < 14) expect(faces.join()).not.toContain('−');
        if (level < 18) expect(faces.join()).not.toContain('×');
        else if (sums > 0) expect(faces[0]).toContain('×');
      });
    });
  });

  it('gives a third more time from two-digit numbers on', () => {
    deals((pairs) => {
      for (const { left, right, faces, long } of pairs) {
        if (faces.some((face) => /[+−×]/.test(face ?? ''))) expect(long).toBeGreaterThan(4 / 3);
        else expect(long).toBe(Math.max(left, right) >= 10 ? 4 / 3 : 1);
      }
    });
  });

  it('flies quicker after a right grab and slower after another, within bounds', () => {
    expect(firstFlight).toBe(5);
    expect(nextFlight(5, true)).toBeLessThan(5);
    expect(nextFlight(5, false)).toBeGreaterThan(5);
    const after = (right: boolean) =>
      Array.from({ length: 40 }).reduce<number>((seconds) => nextFlight(seconds, right), 5);
    expect(after(true)).toBe(2.6);
    expect(after(false)).toBe(9);
  });

  it('leaves the magpie what the child does not take', () => {
    const more = pair(7, 3);
    expect(shareOut(more, 'left')).toEqual({ mine: ['left'], child: 7, magpie: 3 });
    expect(shareOut(more, 'right')).toMatchObject({ child: 3, magpie: 7 });
    expect(shareOut(more, 'equal')).toMatchObject({ child: 3, magpie: 7 });
    expect(shareOut(more, 'late')).toMatchObject({ child: 3, magpie: 7 });
    expect(shareOut(pair(3, 7), 'right')).toMatchObject({ child: 7, magpie: 3 });
  });

  it('shares two equal heaps: both to who saw it, one each after a grab, none when late', () => {
    const same = pair(4, 4);
    expect(shareOut(same, 'equal')).toMatchObject({ child: 8, magpie: 0 });
    expect(shareOut(same, 'left')).toEqual({ mine: ['left'], child: 4, magpie: 4 });
    expect(shareOut(same, 'late')).toMatchObject({ child: 0, magpie: 8 });
  });

  it('starts over when even the spare pairs are used up', () => {
    const pairs = dealPairs(1, stageAt(1), createRng(5));
    expect(pairOf(pairs, 2)).toBe(pairs[2]);
    expect(pairOf(pairs, pairs.length + 2)).toBe(pairs[2]);
  });
});

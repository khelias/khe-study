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
import { createRng } from '../rng';

const stageAt = (level: number) =>
  getCompareNumberStage(getPackItems<CompareNumberStageItem>(MATH_COMPARE_NUMBERS_PACK.id), level);
const deals = (check: (pairs: NutPair[], level: number) => void) => {
  for (let level = 1; level <= 20; level++) {
    for (let seed = 1; seed <= 200; seed++) {
      check(dealPairs(level, stageAt(level), createRng(seed)), level);
    }
  }
};
const pair = (left: number, right: number): NutPair => ({
  left,
  right,
  faces: [null, null],
  long: 1,
});
const worth = (face: string) => face.split(' + ').reduce((sum, part) => sum + Number(part), 0);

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
        const sums = faces.filter((face) => face?.includes('+')).length;
        if (level < 10 || i % 3 !== 2) expect(sums).toBe(0);
        else {
          expect(sums).toBeGreaterThanOrEqual(1);
          expect(Math.max(left, right)).toBeLessThanOrEqual(20);
        }
      });
    });
  });

  it('gives a third more time from two-digit numbers on', () => {
    deals((pairs) => {
      for (const { left, right, faces, long } of pairs) {
        if (faces.some((face) => face?.includes('+'))) expect(long).toBeGreaterThan(4 / 3);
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

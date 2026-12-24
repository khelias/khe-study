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
const PARTS: Record<string, number> = { '½': 2, '⅓': 3, '¼': 4, '⅕': 5 };
const worth = (face: string): number => {
  const [first = '', sign, last] = face.split(' ');
  if (PARTS[first]) return Number(sign) / PARTS[first];
  const [a, b] = [Number(first), Number(last)];
  return sign === '+' ? a + b : sign === '−' ? a - b : sign === '×' ? a * b : a;
};
const isTask = (face: string | null): boolean => /\D/.test(face ?? '');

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

  it('shows what the heap holds: nuts to count, a number, or something to work out', () => {
    const signs = new Map<number, Set<string>>();
    deals((pairs, level) => {
      const here = signs.get(level) ?? new Set<string>();
      signs.set(level, here);
      pairs.forEach(({ left, right, faces }, i) => {
        faces.forEach((face, side) => {
          if (face === null) return expect(level).toBeLessThan(3);
          for (const sign of face.match(/[+−×½⅓¼⅕]/g) ?? []) here.add(sign);
          return expect(worth(face), face).toBe(side ? right : left);
        });
        const worked = faces.filter(isTask).length;
        const every = level < 17 ? 3 : 2;
        if (level < 7 || i % every !== every - 1) expect(worked).toBe(0);
        else expect(worked).toBeGreaterThanOrEqual(level < 19 ? 1 : 2);
      });
    });
    const at = (level: number) => [...signs.get(level)!].sort().join('');
    expect([6, 8, 10, 12, 14, 16].map(at)).toEqual(['', '+', '+', '+−', '+−', '×']);
    expect(at(18)).toBe('¼½⅓⅕');
  });

  it('goes to a hundred, a thousand and ten thousand, with numbers easily taken for each other', () => {
    const numbers = (level: number) =>
      Array.from({ length: 60 }, (_, i) => dealPairs(level, stageAt(level), createRng(i * 7919)))
        .flat()
        .filter(({ faces }) => !faces.some(isTask));
    for (const [level, least, most] of [
      [5, 10, 100],
      [9, 100, 999],
      [13, 1000, 9999],
    ] as const) {
      const pairs = numbers(level);
      for (const { left, right } of pairs) {
        expect(Math.min(left, right)).toBeGreaterThanOrEqual(least);
        expect(Math.max(left, right)).toBeLessThanOrEqual(most);
      }
      const digits = (n: number) => [...String(n)].sort().join('');
      const turned = pairs.filter(
        ({ left, right }) => left !== right && digits(left) === digits(right),
      );
      expect(turned.length / pairs.length, `level ${level}`).toBeGreaterThan(0.05);
    }
  });

  it('gives more time the more there is to read or work out', () => {
    deals((pairs, level) => {
      for (const { left, right, faces, long } of pairs) {
        const most = Math.max(left, right);
        if (faces.some(isTask)) expect(long).toBe(level < 9 ? 5 / 3 : 8 / 3);
        else expect(long).toBe(most >= 1000 ? 5 / 3 : most >= 10 ? 4 / 3 : 1);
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

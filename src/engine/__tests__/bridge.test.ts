import { describe, expect, it } from 'vitest';
import {
  getUnitConversionStage,
  MATH_UNIT_CONVERSIONS_PACK,
  unitsOf,
} from '../../curriculum/packs/math/unit_conversions';
import {
  crossed,
  fitting,
  dealBridges,
  GAPS,
  isStuck,
  lay,
  LOADS,
  markIn,
  mended,
  sumOf,
  waysOver,
  type FillTask,
  type LoadTask,
  type Mark,
  type Piece,
} from '../bridge';
import { createRng } from '../rng';
import { dealt } from './dealt';

const { items } = MATH_UNIT_CONVERSIONS_PACK;
const unitsAt = (level: number) => unitsOf(items, getUnitConversionStage(items, level));
const deals = dealt((level, rng) => dealBridges(level, unitsAt(level), rng));
const SIZE = { mm: 1, cm: 10, m: 1000, km: 1e6, g: 1, kg: 1000, t: 1e6, ml: 1, dl: 100, l: 1000 };
const amount = (mark: Mark) => mark.reduce((sum, { count, unit }) => sum + count * SIZE[unit], 0);
/** Every choice of some of the pieces. */
const choices = (pieces: readonly Piece[]) =>
  Array.from({ length: 2 ** pieces.length }, (_, some) =>
    pieces.map((_piece, i) => i).filter((i) => some & (1 << i)),
  );

describe('the bridge', () => {
  it('is stuck when what is laid leaves room for nothing that is left', () => {
    const pieces = [3, 4, 2].map((size) => ({ size }) as Piece);
    const task = { kind: 'gap', goal: 6, pieces } as unknown as FillTask;
    expect(isStuck(task, [])).toBe(false);
    expect(isStuck(task, [1])).toBe(false);
    expect(isStuck(task, [0])).toBe(false);
    expect(isStuck(task, [0, 2])).toBe(true);
    expect(isStuck(task, [1, 2])).toBe(false);
  });

  it('writes an amount in the largest units it fills', () => {
    expect(markIn(2500, ['cm', 'm'])).toEqual([
      { count: 2, unit: 'm' },
      { count: 50, unit: 'cm' },
    ]);
    expect(markIn(300, ['m', 'cm'])).toEqual([{ count: 30, unit: 'cm' }]);
  });

  it('is five gaps and three loads, with a trough from litres on and a long walk from kilometres on', () => {
    deals((tasks, level) => {
      expect(tasks).toHaveLength(GAPS + LOADS);
      const places = tasks.map(({ kind }) => kind);
      expect(places).toEqual([
        'gap',
        'gap',
        'gap',
        level >= 9 ? 'boardwalk' : 'gap',
        'gap',
        'load',
        level >= 5 ? 'trough' : 'load',
        'load',
      ]);
      expect(tasks[7]).toMatchObject({ kind: 'load', carts: level >= 13 });
    });
  });

  it('marks every piece with what it is, in the units of the level', () => {
    deals((tasks, level) => {
      const units = unitsAt(level);
      for (const task of tasks) {
        for (const { size, mark } of [...task.pieces, { size: task.goal, mark: task.mark }]) {
          expect(amount(mark)).toBe(size);
          expect(mark.every(({ count, unit }) => count > 0 && units.includes(unit))).toBe(true);
        }
      }
    });
  });

  it('can be filled exactly in one way, in more than one unit, and never with its two traps', () => {
    deals((tasks, level) => {
      for (const task of tasks) {
        if (task.kind === 'load') continue;
        const right = choices(task.pieces).filter(
          (taken) => sumOf(task.pieces, taken) === task.goal,
        );
        expect(right).toHaveLength(1);
        expect(right[0]!.length).toBeGreaterThan(1);
        const isTrap = (_: Piece, i: number) => !right[0]!.includes(i);
        const traps = task.pieces.filter(isTrap);
        expect(traps).toHaveLength(2);
        // One has the number of a right piece in another unit.
        const isAlike = ({ mark: [trap] }: Piece) =>
          right[0]!.some((i) => {
            const [{ count, unit }] = task.pieces[i]!.mark;
            return count === trap.count && unit !== trap.unit;
          });
        expect(traps.some(isAlike)).toBe(true);
        expect(new Set(task.pieces.map(({ mark }) => mark[0].unit)).size).toBeGreaterThan(1);
        expect(task.pieces.length).toBeLessThanOrEqual(level < 17 ? 5 : 6);
      }
    });
  });

  it('has gaps and troughs of every size its level may ask for', () => {
    const goals = (level: number, kind: string) => {
      const seen = new Set<number>();
      deals((tasks) => tasks.forEach((task) => task.kind === kind && seen.add(task.goal)), [level]);
      return [...seen].sort((a, b) => a - b);
    };
    expect(goals(1, 'gap')).toEqual([4000, 5000, 6000, 7000]);
    expect(goals(2, 'gap')).toEqual([5000, 6000, 7000, 8000, 9000, 10000, 11000, 12000]);
    expect(goals(5, 'gap')).toEqual([2500, 3000, 3500, 4000, 4500, 5000, 5500, 6000]);
    expect(goals(5, 'trough')).toEqual([2000, 2500, 3000, 3500, 4000, 4500, 5000]);
  });

  it('takes the whole herd over in two trips, though most ways to share it fail', () => {
    deals((tasks) => {
      for (const task of tasks) {
        if (task.kind !== 'load') continue;
        const { good, bad } = waysOver(task);
        expect(good).toBeGreaterThan(0);
        expect(bad).toBeGreaterThan(good);
        const all = sumOf(
          task.pieces,
          task.pieces.map((_, i) => i),
        );
        expect(all).toBeGreaterThan(task.goal);
        expect(new Set(task.pieces.map(({ who }) => who)).size).toBe(task.pieces.length);
        if (!task.carts) continue;
        for (const { size } of task.pieces) {
          expect(size).toBeGreaterThanOrEqual(150_000);
          expect(size).toBeLessThanOrEqual(900_000);
        }
      }
    });
  });

  it('is the same for the same seed, and no gap is as wide as the one before', () => {
    deals((tasks) => {
      const gaps = tasks.slice(0, GAPS).map(({ goal }) => goal);
      expect(gaps.every((goal, i) => goal !== gaps[i - 1])).toBe(true);
    });
    expect(dealBridges(9, unitsAt(9), createRng(3))).toEqual(
      dealBridges(9, unitsAt(9), createRng(3)),
    );
  });

  const piece = (size: number): Piece => ({ size, mark: [{ count: size, unit: 'g' }] });
  const gap: FillTask = {
    kind: 'gap',
    who: 'fox',
    goal: 30,
    mark: [{ count: 3, unit: 'cm' }],
    pieces: [10, 20, 25].map(piece),
  };
  const herd: LoadTask = {
    kind: 'load',
    carts: false,
    goal: 30,
    mark: [{ count: 30, unit: 'g' }],
    pieces: [
      { who: 'fox', ...piece(20) },
      { who: 'owl', ...piece(20) },
      { who: 'duck', ...piece(10) },
    ],
  };

  it('is over a gap only at its exact length, and a piece can be taken back', () => {
    expect(lay(gap, [], 0)).toEqual({ taken: [0], comes: 'more' });
    expect(lay(gap, [0], 0)).toEqual({ taken: [], comes: 'less' });
    expect(lay(gap, [0], 1)).toEqual({ taken: [0, 1], comes: 'fits' });
    expect(lay(gap, [0], 2)).toEqual({ taken: [0, 2], comes: 'over' });
    // A full bridge still waits for the child to send them.
    expect(lay(herd, [0], 2)).toEqual({ taken: [0, 2], comes: 'more' });
  });

  it('gives a herd two trips, and both again when somebody is left behind', () => {
    expect(crossed(herd, { taken: [0], gone: [] })).toBe('again');
    expect(crossed(herd, { taken: [1], gone: [0] })).toBe('left');
    expect(crossed(herd, { taken: [1, 2], gone: [0] })).toBe('all');
    expect(mended(herd, { taken: [1], gone: [0] })).toEqual({ taken: [], gone: [] });
    expect(mended(gap, { taken: [0, 2], gone: [] })).toEqual({ taken: [0], gone: [] });
  });

  it('finds the pieces that fit, and none for a herd', () => {
    expect(fitting({ ...gap, pieces: [5, 1, 20, 10, 27].map(piece) })).toEqual([2, 3]);
    expect(fitting(herd)).toEqual([]);
  });
});

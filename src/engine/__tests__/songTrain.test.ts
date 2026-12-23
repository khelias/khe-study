import { describe, expect, it } from 'vitest';
import {
  cyclesFor,
  MATH_PATTERN_SEQUENCES_PACK,
} from '../../curriculum/packs/math/pattern_sequences';
import {
  CARS,
  dealSongs,
  FILLS,
  seatsOf,
  SINGERS,
  SWAPS,
  tunesFor,
  withSinger,
  wrongCars,
  type FillTrain,
  type SwapTrain,
} from '../songTrain';
import { dealt } from './dealt';

const { items } = MATH_PATTERN_SEQUENCES_PACK;
const all = items.map(({ cycle }) => cycle);
const deals = dealt((level, rng) => dealSongs(level, cyclesFor(items, level), all, rng));
const fills = (check: (train: FillTrain, level: number) => void) =>
  deals((tasks, level) =>
    tasks.forEach((task) => {
      if (task.kind === 'fill') check(task, level);
    }),
  );
const swaps = (check: (train: SwapTrain, level: number) => void) =>
  deals((tasks, level) =>
    tasks.forEach((task) => {
      if (task.kind === 'swap') check(task, level);
    }),
  );

describe('the song train', () => {
  it('is four trains to fill and three with a singer swapped, of eight cars', () => {
    deals((tasks) => {
      expect(tasks.map(({ kind }) => kind).join()).toBe(
        [...Array<string>(FILLS).fill('fill'), ...Array<string>(SWAPS).fill('swap')].join(),
      );
      expect(tasks.every(({ right }) => right.length === CARS)).toBe(true);
    });
  });

  it('can be filled one way only, whichever pattern the child has in mind', () => {
    fills((train) => {
      const { right, empty } = train;
      const tunes = tunesFor(seatsOf(train), all, [...new Set(right)]);
      expect(tunes.join()).toBe(right.join());
      expect(empty.length).toBeGreaterThan(1);
    });
  });

  it('leaves the end empty at first, and cars among the others later', () => {
    fills(({ empty }, level) => {
      const atEnd = empty.every((car, i) => car === CARS - empty.length + i);
      if (level < 5) expect(atEnd).toBe(true);
      expect(empty.length).toBeLessThanOrEqual(level < 3 ? 3 : level < 9 ? 4 : 5);
    });
  });

  it('has one wrong car after a swap, whichever pattern the child has in mind', () => {
    swaps(({ right, bad, now }) => {
      const seats = withSinger(right, bad, now);
      expect(now).not.toBe(right[bad]);
      expect(right).toContain(now);
      expect(tunesFor(seats, all, SINGERS)).toEqual([]);
      expect(wrongCars(seats, all, SINGERS)).toEqual([bad]);
    });
  });

  it('finds every tune that goes with who is seated', () => {
    const [ab, aab] = [
      [0, 1],
      [0, 0, 1],
    ];
    const seats = (row: string) =>
      [...row].map((c) => (c === 'k' ? 'bear' : c === 'f' ? 'frog' : null));
    expect(tunesFor(seats('kf------'), [ab, aab], ['bear', 'frog'])).toHaveLength(1);
    expect(tunesFor(seats('k-------'), [ab, aab], ['bear', 'frog'])).toHaveLength(2);
    expect(tunesFor(seats('kkk-----'), [ab, aab], ['bear', 'frog'])).toEqual([]);
  });
});

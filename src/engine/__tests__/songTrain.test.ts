import { describe, expect, it } from 'vitest';
import {
  cyclesFor,
  MATH_PATTERN_SEQUENCES_PACK,
} from '../../curriculum/packs/math/pattern_sequences';
import {
  CARS,
  dealFamilies,
  dealSongs,
  FILLS,
  HIDES_FROM,
  seatsOf,
  SINGERS,
  SWAPS,
  THREE_HIDE_FROM,
  tunesFor,
  withFamilies,
  withSinger,
  wrongCars,
  type FillTrain,
  type SwapTrain,
} from '../songTrain';
import { createRng } from '../rng';
import { pitchOf } from '../song';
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

const knownAt = (level: number) =>
  items.filter(({ minLevel }) => minLevel <= level).map(({ cycle }) => cycle);

describe('the families of an older child', () => {
  const families = dealt((level, rng) => dealFamilies(level, { known: knownAt(level), all }, rng));

  it('ask no pattern that a later level brings', () => {
    families((trains, level) =>
      trains.forEach(({ right }) => {
        const parts = [...new Set(right)];
        const asked = right.map((who) => parts.indexOf(who)).join('');
        const met = knownAt(Math.max(level, 3)).map((cycle) =>
          right.map((_, i) => cycle[i % cycle.length]).join(''),
        );
        expect(met).toContain(asked);
      }),
    );
  });

  it('are one animal each, another in each train, in as many sizes as it has parts', () => {
    families((trains) => {
      const whose = trains.map(({ right, cast }) => {
        const parts = [...new Set(right)];
        expect(Object.keys(cast!).sort()).toEqual([...parts].sort());
        const notes = parts.map((part) => cast![part]!);
        expect(new Set(notes.map(({ height }) => height)).size).toBe(parts.length);
        const [who, ...others] = new Set(notes.map((note) => note.who));
        expect(others).toEqual([]);
        return who;
      });
      expect(whose[0]).not.toBe(whose[1]);
    });
  });

  it('can be filled one way only, whichever pattern the child has in mind', () => {
    families((trains) =>
      trains.forEach((train) => {
        const tunes = tunesFor(seatsOf(train), all, [...new Set(train.right)]);
        expect(tunes.join()).toBe(train.right.join());
      }),
    );
  });

  it('are told apart by ear: at least a third lies between two of them', () => {
    families((trains) =>
      trains.forEach(({ cast }) => {
        const pitches = Object.values(cast!)
          .map((note) => pitchOf(note))
          .sort((a, b) => a - b);
        pitches.slice(1).forEach((pitch, i) => {
          expect(pitch - pitches[i]!).toBeGreaterThanOrEqual(3);
        });
      }),
    );
  });

  it('are seen before one hides: two sizes, then three, and under leaves two before three', () => {
    families(([one, other], level) => {
      const sizes = [one, other].map(({ right }) => new Set(right).size);
      expect(one.hidden).toBeUndefined();
      if (level < HIDES_FROM) {
        expect(sizes).toEqual([2, 3]);
        expect(other.hidden).toBeUndefined();
      } else {
        expect(sizes).toEqual([3, level < THREE_HIDE_FROM ? 2 : 3]);
        expect(other.hidden).toBe(true);
      }
    });
  });

  it('come with everyone of them on the train, so that each is met before one is asked for', () => {
    families((trains) =>
      trains.forEach((train) => {
        const met = seatsOf(train).filter(Boolean);
        expect(new Set(met).size).toBe(new Set(train.right).size);
      }),
    );
  });

  it('take the place of the last trains to fill, and of no other', () => {
    const tasks = dealSongs(5, cyclesFor(items, 5), all, createRng(1));
    const trains = dealFamilies(5, { known: knownAt(5), all }, createRng(1));
    expect(withFamilies(tasks, trains)).toEqual([
      ...tasks.slice(0, 2),
      ...trains,
      ...tasks.slice(FILLS),
    ]);
    expect(withFamilies(tasks, [])).toEqual(tasks);
  });
});

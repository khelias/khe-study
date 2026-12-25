import { describe, expect, it } from 'vitest';
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import {
  aheadOf,
  answerIn,
  askedBy,
  comers,
  EMPTY_FOREST,
  FOREST_ANIMALS,
  FOREST_FROM,
  FOREST_TASKS,
  hasHollow,
  isAbout,
  isCold,
  isNight,
  isUp,
  livesHere,
  mayMoveIn,
  nextForestTask,
  normalizeForest,
  seasonOf,
  stillAsked,
  withGuest,
  type Forest,
  type ForestAnimal,
  type ForestTask,
  type ForestTime,
} from '../ownForest';
import { nothingMet } from '../rested';
import { createRng } from '../rng';

const facts = ANIMAL_ITEMS;
const at = (month: number, hour = 12, date = 10): ForestTime => ({
  day: `2027-${String(month).padStart(2, '0')}-${String(date).padStart(2, '0')}`,
  month,
  hour,
});

/** Answers right until nobody else may come that day, and says who came. */
function playDay(forest: Forest, time: ForestTime, level: number, rng: () => number) {
  const came: ForestAnimal[] = [];
  const tasks: ForestTask[] = [];
  let now = withGuest(forest, time, facts, rng);
  for (let i = 0; i < 40 && now.guests.length > 0 && mayMoveIn(now, time); i++) {
    const task = nextForestTask(now, { time, facts, level, rng });
    tasks.push(task);
    const { forest: next, movesIn } = answerIn(now, task, time);
    if (movesIn) came.push(movesIn);
    now = withGuest(next, time, facts, rng);
  }
  return { forest: now, came, tasks };
}

const everyone = (month: number): ForestAnimal[] =>
  FOREST_ANIMALS.filter((animal) => isAbout(facts[animal], month));

describe('who comes', () => {
  it.each(Array.from({ length: 12 }, (_, i) => i + 1))(
    'brings everyone who is about in month %i',
    (month) => {
      for (let seed = 1; seed <= 6; seed++) {
        const rng = createRng(seed * 101);
        let forest: Forest = EMPTY_FOREST;
        // Sixteen at three and then two a day, and a day more for the hollow.
        for (let date = 1; date <= 9; date++)
          forest = playDay(forest, at(month, 12, date), 1, rng).forest;
        expect(Object.keys(forest.homes).sort()).toEqual([...everyone(month)].sort());
        expect(comers(forest, at(month, 12, 28), facts)).toEqual([]);
      }
    },
  );

  it('lets three in on the first day and two on the others', () => {
    const rng = createRng(4);
    const first = playDay(EMPTY_FOREST, at(5, 12, 1), 1, rng);
    expect(first.came).toHaveLength(3);
    const second = playDay(first.forest, at(5, 12, 2), 1, rng);
    expect(second.came).toHaveLength(2);
    expect(mayMoveIn(second.forest, at(5, 12, 2))).toBe(false);
  });

  it('brings whoever eats another only after that one', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed);
      let forest: Forest = EMPTY_FOREST;
      const order: ForestAnimal[] = [];
      for (let date = 1; date <= 12; date++) {
        const day = playDay(forest, at(6, 12, date), 9, rng);
        order.push(...day.came);
        forest = day.forest;
      }
      const place = (animal: ForestAnimal) => order.indexOf(animal);
      expect(place('owl')).toBeGreaterThan(place('mouse'));
      expect(place('fox')).toBeGreaterThan(place('mouse'));
      expect(place('lynx')).toBeGreaterThan(place('rabbit'));
      expect(place('hedgehog')).toBeGreaterThan(place('snail'));
    }
  });

  it('gives the flying squirrel a hollow the day after the woodpecker came', () => {
    const today = at(5);
    const forest: Forest = { ...EMPTY_FOREST, homes: { woodpecker: today.day } };
    expect(hasHollow(forest, today)).toBe(false);
    expect(comers(forest, today, facts)).not.toContain('flying-squirrel');
    expect(comers(forest, at(5, 12, 11), facts)).toContain('flying-squirrel');
  });

  it('sends away a guest who has fallen asleep for the winter meanwhile', () => {
    const forest: Forest = { ...EMPTY_FOREST, guests: [{ id: 'hedgehog', step: 'home' }] };
    const [guest] = withGuest(forest, at(12), facts, createRng(1)).guests;
    expect(guest?.id).not.toBe('hedgehog');
  });

  it('keeps a guest where it was until its answer is right', () => {
    const forest: Forest = { ...EMPTY_FOREST, guests: [{ id: 'duck', step: 'home' }] };
    expect(withGuest(forest, at(6), facts, createRng(1)).guests).toEqual(forest.guests);
  });

  it('lets someone in on a day before one it has seen, for a clock set back', () => {
    const forest: Forest = { ...EMPTY_FOREST, homes: { duck: '2027-06-20', frog: '2027-06-20' } };
    expect(mayMoveIn(forest, at(6, 12, 10))).toBe(true);
  });
});

describe('what there is to come back for', () => {
  const forest = (homes: Forest['homes']): Forest => ({ ...EMPTY_FOREST, homes });

  it('is nothing yet while another may come today', () => {
    expect(aheadOf(forest({ mouse: at(6).day }), at(6), facts)).toBeNull();
  });

  it('is the hollow on the day its maker came', () => {
    expect(aheadOf(forest({ woodpecker: at(6).day }), at(6), facts)).toBe('hollow');
  });

  it('is someone more once the day is full, or in winter spring', () => {
    const { day } = at(1);
    const today = { mouse: day, squirrel: day };
    expect(aheadOf(forest({ ...today, fox: day }), at(1), facts)).toBe('someone');
    const all = Object.fromEntries(everyone(1).map((one) => [one, '2026-12-01']));
    expect(aheadOf(forest({ ...all, ...today }), at(1), facts)).toBe('spring');
  });

  it('is nobody when all live there', () => {
    const all = Object.fromEntries(FOREST_ANIMALS.map((one) => [one, '2026-12-01']));
    expect(aheadOf(forest(all), at(6), facts)).toBe('nobody');
  });
});

describe('the tasks', () => {
  const rounds = (level: number, month: number, count = 60) =>
    Array.from({ length: count }, (_, i) => {
      const rng = createRng((i + 1) * 7919 + level);
      const time = at(month, (i * 5) % 24);
      const full: Forest = {
        things: [],
        homes: Object.fromEntries(everyone(month).map((one) => [one, '2026-01-01'])),
        guests: [],
      };
      const forest = i % 2 ? full : withGuest(EMPTY_FOREST, time, facts, rng);
      return { task: nextForestTask(forest, { time, facts, level, rng }), time };
    });

  it.each([1, 4, 7, 10, 13, 16, 20])('has one right answer among its own at level %i', (level) => {
    for (const month of [1, 5, 8, 11]) {
      for (const { task, time } of rounds(level, month)) {
        expect(new Set(task.options).size).toBe(task.options.length);
        expect(task.options.filter((one) => one === task.right)).toHaveLength(1);
        expect(task.options.length).toBeGreaterThanOrEqual(3);
        if (task.kind !== 'awake' && task.kind !== 'winter')
          expect(task.options).toHaveLength(level < FOREST_FROM.more ? 3 : 4);
        const own = facts[task.animal];
        const wrong = task.options.filter((one) => !(one === task.right)) as string[];
        // What would be right too is never offered as wrong.
        if (task.kind === 'home')
          expect(wrong.some((w) => own.homes.includes(w as never))).toBe(false);
        if (task.kind === 'food') {
          const eats = [...(own.food.cold ?? []), ...own.food.warm] as string[];
          expect(wrong.some((w) => eats.includes(w))).toBe(false);
          expect((isCold(time.month) && own.food.cold) || own.food.warm).toContain(task.right);
        }
        if (task.kind === 'awake')
          expect(wrong.some((w) => isUp(facts[w as ForestAnimal], time))).toBe(false);
        if (task.kind === 'winter')
          expect(wrong.some((w) => facts[w as ForestAnimal].awake !== undefined)).toBe(false);
        if (task.kind === 'sign' && task.clue === 'track') expect(own.track).toBe(true);
        if (task.kind === 'sign' && task.clue === 'sign') expect(own.sign).toBe(true);
      }
    }
  });

  it('has five to ask in a row from every forest met on the way', () => {
    for (const month of [1, 4, 6, 10]) {
      for (const level of [1, 11, 15]) {
        const rng = createRng(month * 100 + level);
        let forest: Forest = EMPTY_FOREST;
        for (let date = 1; date <= 10; date++) {
          const time = at(month, (date * 7) % 24, date);
          for (let i = 0; i < FOREST_TASKS * 2; i++) {
            forest = withGuest(forest, time, facts, rng);
            const task = nextForestTask(forest, { time, facts, level, rng });
            expect(task.options).toContain(task.right);
            expect(task.options.length).toBeGreaterThanOrEqual(3);
            forest = answerIn(forest, task, time).forest;
          }
        }
      }
    }
  });

  it('asks who is up no longer once the sun has changed it', () => {
    const task: ForestTask = {
      kind: 'awake',
      animal: 'squirrel',
      right: 'squirrel',
      options: ['squirrel', 'owl', 'lynx'],
      guest: false,
    };
    expect(stillAsked(EMPTY_FOREST, task, at(6, 21), facts)).toBe(true);
    expect(stillAsked(EMPTY_FOREST, task, at(6, 23), facts)).toBe(false);
  });

  it('never offers insects as wrong to one that eats them', () => {
    for (const animal of ['hedgehog', 'frog', 'bat', 'woodpecker'] as const)
      expect(facts[animal].food.warm).toEqual(expect.arrayContaining(['oldtree', 'meadow']));
  });

  it('leaves out who leaves alike tracks at first, and later offers one', () => {
    const forest: Forest = { ...EMPTY_FOREST, guests: [{ id: 'fox', step: 'sign' }] };
    const deal = (level: number, seed: number) =>
      nextForestTask(forest, { time: at(6), facts, level, rng: createRng(seed) }).options;
    for (let seed = 1; seed < 20; seed++) {
      expect(deal(1, seed)).not.toContain('lynx');
      expect(deal(3, seed)).toContain('lynx');
    }
  });

  it('asks who is up only from its level on', () => {
    const kinds = (level: number) => new Set(rounds(level, 6, 200).map(({ task }) => task.kind));
    expect([...kinds(FOREST_FROM.awake - 1)].sort()).toEqual(['food', 'home', 'sign']);
    expect(kinds(FOREST_FROM.awake)).toContain('awake');
    expect(kinds(FOREST_FROM.winter)).toContain('winter');
  });

  it('does not repeat itself to one who has met something', () => {
    const rested = nothingMet();
    const full: Forest = {
      ...EMPTY_FOREST,
      homes: Object.fromEntries(FOREST_ANIMALS.map((one) => [one, '2026-01-01'])),
    };
    const rng = createRng(3);
    const names = Array.from({ length: 25 }, () => {
      const name = askedBy(nextForestTask(full, { time: at(6), facts, level: 5, rng }, rested));
      rested.note(name);
      return name;
    });
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('an answer', () => {
  it('brings the home, then the food, and then the animal', () => {
    const time = at(6);
    let forest: Forest = { ...EMPTY_FOREST, guests: [{ id: 'beaver', step: 'sign' }] };
    const step = () => {
      const task = nextForestTask(forest, { time, facts, level: 1, rng: createRng(2) });
      const change = answerIn(forest, task, time);
      forest = change.forest;
      return change;
    };
    expect(step().thing).toBeUndefined();
    expect(step().thing).toBe('pond');
    // It eats what grows in the pond that is there already.
    const last = step();
    expect(last.thing).toBeUndefined();
    expect(last.movesIn).toBe('beaver');
    expect(livesHere(forest, 'beaver')).toBe(true);
    expect(forest.guests).toEqual([]);
  });

  it('is the same forest while whoever waits still does', () => {
    const forest: Forest = { ...EMPTY_FOREST, guests: [{ id: 'fox', step: 'home' }] };
    expect(withGuest(forest, at(6), facts, createRng(1))).toBe(forest);
  });

  it('changes nothing when it was about no guest', () => {
    const task: ForestTask = {
      kind: 'winter',
      animal: 'bear',
      right: 'bear',
      options: ['bear', 'fox', 'owl'],
      guest: false,
    };
    expect(answerIn(EMPTY_FOREST, task, at(1))).toEqual({ forest: EMPTY_FOREST });
  });
});

describe('the time', () => {
  it('knows the seasons and the snowy half of the year', () => {
    expect([12, 1, 2, 3, 6, 9].map(seasonOf)).toEqual([
      'winter',
      'winter',
      'winter',
      'spring',
      'summer',
      'autumn',
    ]);
    expect([10, 11, 3, 4].map(isCold)).toEqual([false, true, true, false]);
  });

  it('is dark at four on a December afternoon and light at ten on a June evening', () => {
    expect(isNight({ month: 12, hour: 16 })).toBe(true);
    expect(isNight({ month: 6, hour: 22 })).toBe(false);
    expect(isNight({ month: 6, hour: 23 })).toBe(true);
  });
});

describe('a stored forest', () => {
  it('comes back whole, without what is malformed', () => {
    expect(normalizeForest(undefined)).toEqual(EMPTY_FOREST);
    expect(normalizeForest('trees')).toEqual(EMPTY_FOREST);
    expect(
      normalizeForest({
        things: ['pond', 'castle', 'pond'],
        homes: { duck: '2027-05-01', dragon: '2027-05-01', frog: 3 },
        guests: [{ id: 'fox', step: 'home' }, { id: 'fox', step: 'dance' }, null],
      }),
    ).toEqual({
      things: ['pond'],
      homes: { duck: '2027-05-01' },
      guests: [{ id: 'fox', step: 'home' }],
    });
  });
});

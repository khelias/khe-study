import { describe, expect, it } from 'vitest';
import '../../games/registrations';
import { gameRegistry } from '../../games/registry';
import type { MathSnakeProblem, SnakeTask } from '../../types/game';
import {
  applesAt,
  askOf,
  bitesOf,
  createMathSnakeProblem,
  fitsNext,
  kindsAt,
  labelOf,
  mayNeed,
  SNAKE_TASKS,
} from '../mathSnake';
import { metBefore } from '../../test/metBefore';
import { factsAt, pairsOf, sumBandAt } from '../numberLadder';
import { createRng } from '../rng';

const SNAKES = [
  'addition_snake',
  'addition_big_snake',
  'subtraction_snake',
  'subtraction_big_snake',
  'multiplication_snake',
  'multiplication_big_snake',
];
const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);
const deal = (id: string, level: number, seed: number) =>
  gameRegistry.get(id)!.generator(level, createRng(seed)) as MathSnakeProblem;

/** The value of one side of a written sum. */
const worth = (side: string): number => {
  const parts = side.trim().split(' ');
  // × and ÷ go before + and −.
  const flat: (string | number)[] = [Number(parts[0])];
  for (let i = 1; i < parts.length; i += 2) {
    const [sign, n] = [parts[i]!, Number(parts[i + 1])];
    const last = flat[flat.length - 1] as number;
    if (sign === '×') flat[flat.length - 1] = last * n;
    else if (sign === '÷') flat[flat.length - 1] = last / n;
    else flat.push(sign, n);
  }
  let total = flat[0] as number;
  for (let i = 1; i < flat.length; i += 2) {
    total += (flat[i] === '+' ? 1 : -1) * (flat[i + 1] as number);
  }
  return total;
};
const isTrue = (written: string): boolean => {
  const [a = '', b = ''] = written.split('=');
  return worth(a) === worth(b);
};

/** Every way to eat the task to its end. */
function waysOf(task: SnakeTask, eaten: number[] = [], left = task.values): number[][] {
  if (eaten.length === bitesOf(task)) return [eaten];
  return left.flatMap((value, i) => {
    const rest = left.filter((_, k) => k !== i);
    return fitsNext(task, eaten, value, rest) ? waysOf(task, [...eaten, value], rest) : [];
  });
}

describe('what Numbrimadu asks', () => {
  it('can be eaten to its end in every snake at every level, and what it then says is true', () => {
    for (const id of SNAKES) {
      for (const level of LEVELS) {
        for (let seed = 1; seed <= 25; seed++) {
          const { tasks } = deal(id, level, seed);
          expect(tasks).toHaveLength(SNAKE_TASKS);
          for (const task of tasks) {
            const says = `${id} ${level} ${seed}: ${JSON.stringify(task)}`;
            const ways = waysOf(task);
            expect(ways.length, says).toBeGreaterThan(0);
            expect(
              task.values.every((n) => Number.isInteger(n) && n >= 0 && n < 1000),
              says,
            ).toBe(true);
            if (task.kind === 'row') continue;
            for (const way of ways) expect(isTrue(askOf(task, way)), says).toBe(true);
          }
        }
      }
    }
  });

  it('has one right apple for a sum, and more apples as the levels go', () => {
    for (const id of SNAKES) {
      for (const level of LEVELS) {
        for (const task of deal(id, level, 7).tasks) {
          if (task.kind !== 'answer') continue;
          expect(new Set(task.values).size).toBe(applesAt(level));
          expect(task.values.filter((n) => isTrue(askOf(task, [n])))).toEqual([task.answer]);
        }
      }
    }
  });

  it('keeps an apple that takes nobody further among the numbers to put together', () => {
    for (const id of SNAKES) {
      for (const task of deal(id, 12, 5).tasks) {
        if (task.kind === 'pick') expect(task.values.length).toBeGreaterThan(task.count);
      }
    }
  });

  it('asks no two alike in a round, or hardly ever', () => {
    let alike = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const labels = deal('addition_big_snake', 8, seed).tasks.map(labelOf);
      alike += labels.length - new Set(labels).size;
    }
    expect(alike).toBe(0);
  });

  it('brings a new kind of task at 2, 4, 8, 13 and 15', () => {
    const has = (level: number, is: (task: SnakeTask) => boolean) =>
      deal('addition_snake', level, 3).tasks.some(is);
    expect(new Set(kindsAt(1))).toEqual(new Set(['answer']));
    expect(kindsAt(2)).toContain('pick');
    expect(kindsAt(3)).not.toContain('row');
    expect(kindsAt(4)).toContain('row');
    const three = (task: SnakeTask) => task.kind === 'pick' && task.count === 3;
    const same = (task: SnakeTask) =>
      task.kind === 'answer' && /^\d+ \+ \d+ = \? \+ \d+$/.test(task.equation);
    const chain = (task: SnakeTask) =>
      task.kind === 'answer' && /^\d+ \+ \d+ \+ \d+$/.test(task.equation);
    expect([has(7, three), has(8, three)]).toEqual([false, true]);
    expect([has(12, same), has(13, same)]).toEqual([false, true]);
    expect([has(14, chain), has(15, chain)]).toEqual([false, true]);
  });

  it('stays in the bottom third of the numbers for a new child, and asks no missing one', () => {
    for (let seed = 1; seed <= 40; seed++) {
      for (const task of deal('addition_snake', 1, seed).tasks) {
        if (task.kind !== 'answer') continue;
        expect(task.answer).toBeLessThanOrEqual(10);
        expect(task.equation).not.toContain('?');
      }
    }
    // A pack with nothing in it still gives sums.
    expect(createMathSnakeProblem([], 1).tasks).toHaveLength(SNAKE_TASKS);
  });
});

describe('a bite', () => {
  const pick: SnakeTask = { kind: 'pick', op: '−', count: 2, target: 4, values: [9, 5, 6, 3] };
  const row: SnakeTask = { kind: 'row', order: [3, 6, 9], step: 3, values: [6, 9, 8, 3] };

  it('of a difference is the larger one first', () => {
    expect(fitsNext(pick, [], 9, [5, 6, 3])).toBe(true);
    expect(fitsNext(pick, [], 5, [9, 6, 3])).toBe(false);
    expect(fitsNext(pick, [], 3, [9, 5, 6])).toBe(false);
    expect(fitsNext(pick, [9], 6, [5, 3])).toBe(false);
    expect(fitsNext(pick, [9], 5, [6, 3])).toBe(true);
  });

  it('too early is laid back when the task needs it later, and one it never needs is not', () => {
    expect(mayNeed(pick, [], 5, [9, 6, 3])).toBe(true);
    expect(mayNeed(pick, [], 3, [9, 5, 6])).toBe(false);
    expect(fitsNext(row, [3], 9, [6, 8])).toBe(false);
    expect(mayNeed(row, [3], 9, [6, 8])).toBe(true);
    expect(mayNeed(row, [3], 8, [6, 9])).toBe(false);
  });

  it('is written where it belongs', () => {
    const sum: SnakeTask = { kind: 'answer', equation: '7 + 5', answer: 12, fact: '', values: [] };
    expect(askOf(sum, [])).toBe('7 + 5 = ?');
    expect(askOf(sum, [12])).toBe('7 + 5 = 12');
    expect(askOf(pick, [])).toBe('? − ? = 4');
    expect(askOf(pick, [9])).toBe('9 − ? = 4');
    expect(askOf(row, [3, 6])).toBe('3, 6, ?');
    expect(askOf(row, [3, 6, 9])).toBe('3, 6, 9');
  });
});

describe('a weak fact', () => {
  it('is drilled in the multiplication snakes however lately it was met', () => {
    const { generator, contentPackId } = gameRegistry.get('multiplication_big_snake')!;
    const pairs = Array.from({ length: 9 }, (_, i) => i + 2).flatMap((a) =>
      Array.from({ length: 11 - a }, (_, i) => [a, a + i] as const),
    );
    const factsKnown = Object.fromEntries(
      pairs.map(([a, b]) => [
        `${a}x${b}`,
        { attempts: 10, correct: a === 7 && b === 8 ? 3 : 10, avgResponseMs: 0, lastSeen: 0 },
      ]),
    );
    const rested = () =>
      metBefore('7 × 8', '8 × 7', '7 × ? = 56', '? × 8 = 56', '? × 7 = 56', '8 × ? = 56');
    const rounds = Array.from(
      { length: 40 },
      (_, i) =>
        generator(20, createRng((i + 1) * 7919), {
          contentPackId,
          rested: rested(),
          skillChallenge: { factsKnown },
        }) as MathSnakeProblem,
    );
    const drilled = rounds.filter(({ tasks }) =>
      tasks.some((task) => task.kind === 'answer' && task.fact === '7x8'),
    );
    expect(drilled.length).toBeGreaterThan(20);
  });
});

describe('the numbers of a level', () => {
  const tasksAt = (id: string, level: number) =>
    Array.from({ length: 12 }, (_, seed) => deal(id, level, (seed + 1) * 7919).tasks).flat();

  it.each([
    ['addition_snake', 20],
    ['subtraction_snake', 20],
    ['addition_big_snake', 100],
    ['subtraction_big_snake', 100],
  ] as const)('are never easier than its step in %s', (id, within) => {
    for (const level of LEVELS) {
      const sums = pairsOf(sumBandAt(within, level)).map(([a, b]) => a + b);
      const [least, most] = [Math.min(...sums), Math.max(...sums)];
      for (const task of tasksAt(id, level)) {
        if (task.kind === 'row') continue;
        // What the parts make together, or what is taken away from.
        const [side = ''] =
          task.kind === 'pick'
            ? [String(task.op === '−' ? Math.max(...task.values) : task.target)]
            : task.equation
                .replace('?', String(task.answer))
                .split(' = ')
                .sort((a, b) => b.length - a.length);
        const whole = side.includes('+') ? worth(side) : Number(side.split(' ')[0]);
        expect(whole, `${labelOf(task)} at ${level}`).toBeGreaterThanOrEqual(least);
        if (task.kind === 'answer') expect(whole, labelOf(task)).toBeLessThanOrEqual(most);
      }
    }
  });

  it.each([
    ['multiplication_snake', 5],
    ['multiplication_big_snake', 10],
  ] as const)('come from the tables that are open in %s', (id, upTo) => {
    for (const level of LEVELS) {
      const facts = factsAt(upTo, level);
      const products = new Set(facts.map(([a, b]) => a * b));
      for (const task of tasksAt(id, level)) {
        if (task.kind === 'pick')
          expect(products, `${labelOf(task)} at ${level}`).toContain(task.target);
        if (task.kind === 'answer')
          expect(
            facts.map(([a, b]) => `${a}x${b}`),
            `at ${level}`,
          ).toContain(task.fact);
      }
    }
  });
});

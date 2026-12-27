import { describe, expect, it } from 'vitest';
import { forestIn, MONTHS } from '../../games/forestChoir/cast';
import { dealChoir, isNightTask, SPOTS, TASKS } from '../forestChoir';
import { nothingMet } from '../rested';
import { createRng } from '../rng';

const LEVELS = [1, 2, 3, 5, 7, 9, 11, 13, 20];
const rounds = LEVELS.flatMap((level) =>
  MONTHS.flatMap((month) =>
    Array.from({ length: 60 }, (_, seed) => {
      const forest = forestIn(month);
      const rng = createRng(seed * 31 + month);
      return { level, month, forest, tasks: dealChoir(level, forest, nothingMet(), rng) };
    }),
  ),
);

describe('a night of the forest choir', () => {
  it('has six tasks, and each can be done', () => {
    for (const { level, month, forest, tasks } of rounds) {
      expect(tasks).toHaveLength(TASKS);
      const byFire = new Set<string>();
      for (const [turn, task] of tasks.entries()) {
        const where = `level ${level}, month ${month}, task ${turn}`;
        const callers = task.bar.calls.map(({ id }) => id);
        const there = task.shapes.map(({ id }) => id);
        expect(new Set(callers).size, where).toBe(callers.length);
        if (task.sort === 'silent') {
          expect(callers.length, where).toBeGreaterThanOrEqual(3);
          expect(callers, where).toContain(task.silent);
          expect(
            callers.every((id) => byFire.has(id)),
            where,
          ).toBe(true);
          continue;
        }
        expect(callers.length, where).toBeGreaterThan(0);
        // Everyone who calls is there, and someone who does not.
        expect(
          callers.every((id) => there.includes(id)),
          where,
        ).toBe(true);
        expect(there.length, where).toBeGreaterThan(callers.length);
        expect(
          there.some((id) => byFire.has(id)),
          where,
        ).toBe(false);
        // Nobody calls at an hour that is not its own, and each has a place to itself.
        const about = (isNightTask(turn) ? forest.night : forest.dawn).map(({ id }) => id);
        expect(
          there.every((id) => about.includes(id)),
          where,
        ).toBe(true);
        expect(new Set(task.shapes.map(({ spot }) => spot)).size, where).toBe(there.length);
        for (const { id, spot } of task.shapes)
          if (forest.night.concat(forest.dawn).find((one) => one.id === id)!.haunt === 'tree')
            expect(SPOTS[spot], where).not.toBe('water');
        callers.forEach((id) => byFire.add(id));
      }
    }
  });

  it('lets no two sound together that are taken for one another', () => {
    for (const { forest, tasks } of rounds)
      for (const { bar } of tasks)
        for (const [i, a] of bar.calls.entries())
          for (const b of bar.calls.slice(i + 1)) expect(forest.alike(a.id, b.id)).toBe(false);
  });

  it('puts one beside them that sounds much alike, once the level says so', () => {
    for (const { forest, tasks } of rounds.filter(({ level }) => level === 11))
      for (const { bar, shapes } of [tasks[0]!, tasks[3]!]) {
        const callers = bar.calls.map(({ id }) => id);
        const others = shapes.filter(({ id }) => !callers.includes(id));
        expect(others.some(({ id }) => callers.some((one) => forest.alike(one, id)))).toBe(true);
      }
  });

  it('asks for as many as its level says', () => {
    const count = (level: number) =>
      rounds
        .filter((one) => one.level === level)
        .map(({ tasks }) => tasks.map(({ bar }) => bar.calls.length).join(''));
    const share = (level: number, wish: string) =>
      count(level).filter((one) => one === wish).length / count(level).length;
    expect(share(1, '111111')).toBe(1);
    expect(share(3, '122222')).toBe(1);
    expect(share(5, '222223')).toBeGreaterThan(0.9);
    expect(share(7, '223224')).toBeGreaterThan(0.9);
    expect(share(9, '323334')).toBeGreaterThan(0.9);
    expect(share(13, '244435')).toBeGreaterThan(0.6);
  });
});

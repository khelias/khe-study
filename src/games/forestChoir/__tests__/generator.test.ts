import { describe, expect, it } from 'vitest';
import { askedIn, TASKS } from '../../../engine/forestChoir';
import { restedBy } from '../../../engine/rested';
import { createRng } from '../../../engine/rng';
import type { ForestAnimal } from '../../../engine/ownForest';
import { KNOWN } from '../../ownForest/calling';
import { forestIn, MONTHS } from '../cast';
import { generateForestChoir } from '../generator';

const SEEDS = Array.from({ length: 30 }, (_, seed) => seed + 1);

describe('generateForestChoir', () => {
  it('deals a whole night at every level, all of it from one month', () => {
    for (let level = 1; level <= 14; level++)
      for (const seed of SEEDS) {
        const { tasks } = generateForestChoir(level, createRng(seed));
        expect(tasks).toHaveLength(TASKS);
        const there = tasks.flatMap(({ shapes }) => shapes.map(({ id }) => id));
        const months = MONTHS.filter((month) => {
          const { night, dawn } = forestIn(month);
          const about = new Set<ForestAnimal>([...night, ...dawn].map(({ id }) => id));
          return there.every((id) => about.has(id));
        });
        expect(months, `level ${level}, seed ${seed}`).not.toEqual([]);
      }
  });

  it('asks first for those the child has not met', () => {
    let again = 0;
    let anyhow = 0;
    for (const seed of SEEDS) {
      const met = new Set<string>(askedIn(generateForestChoir(3, createRng(seed)).tasks));
      const count = (rested?: ReturnType<typeof restedBy>) =>
        askedIn(
          generateForestChoir(3, createRng(seed + 100), rested ? { rested } : {}).tasks,
        ).filter((id) => met.has(id)).length;
      again += count(restedBy((key) => (met.has(key) ? 1 : 0)));
      anyhow += count();
    }
    expect(again).toBeLessThan(anyhow / 2);
  });

  it('begins with well-known callers', () => {
    for (const seed of SEEDS) {
      const [first] = askedIn(generateForestChoir(1, createRng(seed)).tasks);
      expect(KNOWN).toContain(first);
    }
  });
});

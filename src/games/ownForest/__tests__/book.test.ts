import { describe, expect, it } from 'vitest';
import { createRng } from '../../../engine/rng';
import {
  EMPTY_FOREST,
  YEAR,
  type Forest,
  type ForestAnimal,
  type Need,
} from '../../../engine/ownForest';
import { aboutIn, CAST } from '../cast';
import {
  allHelped,
  brings,
  BRINGS,
  countOf,
  deal,
  hasPart,
  helped,
  levelOf,
  movedOn,
  canPlay,
  opened,
  winnable,
} from '../needs';
import { allFoodOf, foodOf, hasTrail, homeOf, movesOf, partsOf } from '../pages';
import { GAITS, trackOf } from '../prints';
import { apart, CLEARINGS, cross, layTrails, stepsOn } from '../trails';
import { ANIMAL_ITEMS } from '../../../curriculum/packs/nature/forest';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3, 4, 5, 6];
const STEPS = YEAR.map((_, i) => i);

/** Plays every need that is dealt for so many steps of the year. */
function play(steps: number, seed: number, from: Forest = EMPTY_FOREST, reads = true): Forest {
  const rng = createRng(seed);
  let forest = opened(from, 12, false, rng, reads);
  for (let i = 0; i < steps; i += 1) {
    for (const need of forest.needs) forest = helped(forest, need);
    expect(allHelped(forest)).toBe(true);
    forest = movedOn(forest, rng, reads);
  }
  return forest;
}

const followed = Object.keys(GAITS) as ForestAnimal[];

describe('the pages', () => {
  it('tell of a home, food and a fact of all forty, and of the way of one with a trail', () => {
    for (const { id } of CAST) {
      for (const says of [homeOf(id), foodOf(id), allFoodOf(id)]) expect(says).toMatch(/[.!]$/);
      if (hasTrail(id)) expect(movesOf(id) ?? ANIMAL_ITEMS[id].sign).toBeTruthy();
      expect(partsOf(id)).toEqual(expect.arrayContaining(['food', 'home', 'fact']));
    }
    for (const id of followed) expect(trackOf(id)).toBeDefined();
  });

  it('tell what is eaten in this season', () => {
    expect(foodOf('bear', 5)).toContain('Kevadel');
    expect(foodOf('fox', 1)).toContain('Talvel');
    expect(foodOf('fox', 7)).not.toContain('Talvel');
  });
});

describe('those who ask for help', () => {
  it('are three different animals that are about, with a kind each while there are three kinds', () => {
    for (const seed of SEEDS)
      for (const forest of [EMPTY_FOREST, play(5, seed), play(24, seed)])
        for (const step of STEPS) {
          const needs = deal(forest, step, createRng(seed));
          expect(needs).toHaveLength(3);
          expect(new Set(needs.map(({ id }) => id)).size).toBe(3);
          const about = aboutIn(YEAR[step]!.month, YEAR[step]!.dark).map(({ id }) => id);
          for (const { id } of needs) expect(about).toContain(id);
          expect(needs.filter(({ kind }) => kind === 'young').length).toBeLessThanOrEqual(1);
        }
  });

  it('bring what the book lacks while there is any here', () => {
    for (const seed of SEEDS) {
      const forest = play(3, seed);
      for (const step of STEPS)
        expect(deal(forest, step, createRng(seed)).some((need) => brings(forest, need))).toBe(true);
    }
  });

  it('fill all that can be won in the end, and each of the forty is met', () => {
    const forest = play(150, 7);
    const { won, all } = countOf(forest);
    expect(won).toBe(all);
    for (const { id } of CAST)
      for (const part of winnable(id)) expect(hasPart(forest, id, part)).toBe(true);
  });

  it('ask no riddles of one who does not read yet, whose book fills all the same', () => {
    const forest = play(150, 7, EMPTY_FOREST, false);
    expect(forest.helps.riddle).toBeUndefined();
    const { won, all } = countOf(forest);
    expect(won).toBe(all);
  });

  it('bring the part however it went, a fact the second time and then no more', () => {
    const need: Need = { id: 'fox', kind: 'tracks' };
    expect(brings(EMPTY_FOREST, need)).toBe(BRINGS.tracks);
    const once = helped(EMPTY_FOREST, need);
    expect(brings(once, need)).toBe('fact');
    expect(brings(helped(once, need), need)).toBeNull();
  });

  it('are at their easiest the first time, and then go by the level of the learner', () => {
    const after = (helps: number) => ({ ...EMPTY_FOREST, helps: { tracks: helps } });
    const levels = (level: number) => [0, 1, 2, 9].map((n) => levelOf(after(n), 'tracks', level));
    expect(levels(1)).toEqual([1, 1, 2, 2]);
    expect(levels(4)).toEqual([1, 2, 3, 3]);
    expect(levels(9)).toEqual([1, 3, 4, 4]);
    expect(levels(20)).toEqual([1, 6, 6, 6]);
    expect(levelOf(after(9), 'young', 9)).toBe(1);
  });

  it('begin with an easy trail in every season', () => {
    for (const month of [1, 4, 7, 10])
      for (const dark of [false, true])
        expect(opened(EMPTY_FOREST, month, dark, createRng(3)).needs[0]!.kind).toBe('tracks');
  });
});

describe('the trails', () => {
  it('go through three clearings, crossed by others, and join from one to the next', () => {
    let crossed = 0;
    let all = 0;
    // Laying one takes some 20 ms, so each seed has two of the levels.
    for (const seed of SEEDS)
      for (const level of LEVELS.filter((one) => one % 3 === seed % 3)) {
        const id = followed[(seed * 7 + level) % followed.length]!;
        const trails = layTrails(id, level, 0, createRng(seed * 31 + level));
        expect(trails).toHaveLength(CLEARINGS);
        trails.forEach(({ main, others, to }, k) => {
          const line = [...main.way, ...(main.leap ?? [])];
          const end = line[line.length - 1]!;
          expect(apart(main.way[0]!, end)).toBeGreaterThan(0.3);
          expect(others.length).toBeGreaterThan(0);
          for (const other of others) expect(other.id).not.toBe(id);
          all += 1;
          if (others.some((one) => cross(line, one.way))) crossed += 1;
          const next = trails[k + 1];
          if (to === 'far' && next) expect(next.main.way[0]![0]).toBeCloseTo(end[0], 5);
          else if (next) expect(next.main.way[0]![1]).toBeCloseTo(end[1], 5);
        });
      }
    expect(crossed / all).toBeGreaterThan(0.95);
  });

  it('have tracks enough to follow on a phone and on a tablet, none far from the next', () => {
    for (const seed of SEEDS)
      for (const ground of [
        { left: 0, top: 260, width: 390, height: 380 },
        { left: 0, top: 380, width: 1180, height: 420 },
      ])
        for (const { main } of layTrails(
          followed[seed % followed.length]!,
          1,
          4,
          createRng(seed),
        )) {
          const steps = stepsOn(main.way, main.id, ground, 40);
          expect(steps.length).toBeGreaterThan(2);
          for (const [i, one] of steps.slice(1).entries())
            expect(Math.hypot(one.x - steps[i]!.x, one.y - steps[i]!.y)).toBeLessThan(230);
        }
  });

  it('let the hare leap aside from the second level on', () => {
    const leaps = SEEDS.filter((seed) => layTrails('rabbit', 3, 0, createRng(seed))[1]!.main.leap);
    expect(leaps.length / SEEDS.length).toBeGreaterThan(0.8);
  });
});

describe('the forest', () => {
  it('opens with three who ask also when what was stored lacks them', () => {
    const left: Forest = { ...EMPTY_FOREST, step: 2, needs: [{ id: 'fox', kind: 'tracks' }] };
    const forest = opened(left, 5, false, createRng(1));
    expect(forest.needs).toHaveLength(3);
    expect(forest.step).toBe(2);
    expect(opened(forest, 1, true, createRng(2))).toBe(forest);
  });

  it('gives another help for one that an animal cannot ask for any more', () => {
    const left = opened({ ...EMPTY_FOREST, step: 2 }, 5, false, createRng(1));
    const [first, , third] = left.needs;
    const needs = [first!, { id: 'snail', kind: 'voice' } as const, third!];
    const next = opened({ ...left, needs }, 5, false, createRng(2)).needs;
    expect(next).toHaveLength(3);
    expect(next.slice(0, 2)).toEqual([first, third]);
    expect(next.every(({ kind, id }) => canPlay(kind, id, 2))).toBe(true);
  });

  it('begins with an easy trail, and with another two kinds where there are so many', () => {
    for (const seed of SEEDS)
      for (const month of [1, 4, 7, 10]) {
        const { needs } = opened(EMPTY_FOREST, month, true, createRng(seed));
        expect(needs[0]!.kind).toBe('tracks');
        expect(new Set(needs.map(({ id }) => id)).size).toBe(3);
        expect(new Set(needs.map(({ kind }) => kind)).size).toBeGreaterThan(1);
      }
  });
});

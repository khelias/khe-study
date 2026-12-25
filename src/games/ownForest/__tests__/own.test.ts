import { describe, expect, it } from 'vitest';
import { createRng } from '../../../engine/rng';
import { colOf, creeps, layGround, nextTo, rowOf, wayTo } from '../digging';
import { climbed, dealGlides, HIGHEST, isRight, landsAt, LOWEST } from '../gliding';
import { canPlay, deal } from '../needs';
import { EMPTY_FOREST, YEAR, type ForestAnimal, type Kind } from '../../../engine/ownForest';

const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3, 4, 5, 6];

describe('the glides', () => {
  it('can each be made from a height that can be climbed to', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS)
        for (const glide of dealGlides(level, createRng(seed))) {
          let [at, up] = [LOWEST, true];
          let right = 0;
          let outside = 0;
          for (let i = 0; i < 400; i += 1) {
            ({ at, up } = climbed(at, up, 0.006));
            if (at < LOWEST || at > HIGHEST) outside += 1;
            if (isRight(at, glide)) right += 1;
          }
          expect(outside).toBe(0);
          expect(right, `${seed} ${level}`).toBeGreaterThan(7);
          // At the pace it climbs, there is a fifth of a second at least, and more after each miss.
          expect(
            Math.min(HIGHEST, glide.at + 0.24 + glide.wind + glide.near) -
              (glide.at + 0.24 + glide.wind - glide.near),
          ).toBeGreaterThan(0.07);
          expect(landsAt(LOWEST, glide)).toBeLessThan(glide.at - glide.near);
        }
  });
});

describe('the ground', () => {
  it('leaves a way round the stones to every cell', () => {
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        const ground = layGround(7, 9, 2 + level * 2, createRng(seed));
        const start = 3;
        for (let cell = 0; cell < 63; cell += 1) {
          if (cell === start || ground.stones.has(cell)) continue;
          const way = wayTo(ground, new Set([start]), start, cell);
          expect(way[way.length - 1]).toBe(cell);
          expect(way.every((one, i) => nextTo(ground, i ? way[i - 1]! : start).includes(one))).toBe(
            true,
          );
        }
      }
  });

  it('keeps a worm that fell into a tunnel, and lets no other near the mole', () => {
    const ground = layGround(7, 7, 0, createRng(1));
    const worm = { key: 1, at: 24 };
    expect(creeps(worm, ground, new Set([24]), 3, createRng(1))).toBe(24);
    const far = (cell: number, from: number) =>
      Math.abs(colOf(ground, cell) - colOf(ground, from)) +
      Math.abs(rowOf(ground, cell) - rowOf(ground, from));
    const next = creeps(worm, ground, new Set(), 23, createRng(1));
    expect(far(next, 23)).toBeGreaterThan(far(24, 23));
  });
});

describe('the games of one animal', () => {
  const OWN: readonly (readonly [Kind, ForestAnimal])[] = [
    ['dam', 'beaver'],
    ['acorns', 'jay'],
    ['hunt', 'fox'],
    ['glide', 'flying-squirrel'],
    ['dig', 'mole'],
    ['honey', 'bear'],
  ];
  it('are each dealt within a year, to that animal alone', () => {
    for (const [kind, id] of OWN) {
      const steps = YEAR.map((_, step) => step);
      expect(steps.some((step) => canPlay(kind, id, step))).toBe(true);
      expect(steps.some((step) => canPlay(kind, 'owl', step))).toBe(false);
      const dealt = steps.some((step) =>
        SEEDS.some((seed) =>
          deal(EMPTY_FOREST, step, createRng(seed)).some((one) => one.kind === kind),
        ),
      );
      expect(dealt, kind).toBe(true);
    }
  });
});

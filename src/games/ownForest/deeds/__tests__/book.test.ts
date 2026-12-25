import { describe, expect, it } from 'vitest';
import { createRng } from '../../../../engine/rng';
import { aboutIn, CAST } from '../cast';
import {
  allHelped,
  brings,
  BRINGS,
  countOf,
  deal,
  hasPart,
  helped,
  KINDS,
  levelOf,
  movedOn,
  NOTHING,
  opened,
  readKept,
  winnable,
  YEAR,
  type Kept,
} from '../needs';
import { hasTrail, pageOf, partsOf } from '../pages';
import { GAITS, trackOf } from '../prints';
import { apart, CLEARINGS, cross, layTrails, stepsOn } from '../trails';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);
const LEVELS = [1, 2, 3, 4, 5, 6];
const STEPS = YEAR.map((_, i) => i);

/** Plays every need that is dealt for so many steps of the year. */
function play(steps: number, seed: number, from: Kept = NOTHING): Kept {
  const rng = createRng(seed);
  let kept = opened(from, 12, false, rng);
  for (let i = 0; i < steps; i += 1) {
    for (const need of kept.needs) kept = helped(kept, need);
    expect(allHelped(kept)).toBe(true);
    kept = movedOn(kept, rng);
  }
  return kept;
}

describe('the pages', () => {
  it('tell of a home, food and a fact of all forty, each with its sources', () => {
    for (const { id } of CAST) {
      const page = pageOf(id);
      for (const says of [page.home.says, page.food.says, page.fact]) expect(says).toMatch(/[.!]$/);
      expect(page.home.at.length).toBeGreaterThan(0);
      expect(page.food.eats.length).toBeGreaterThan(0);
      for (const source of page.sources) expect(source).toMatch(/^https:\/\//);
      if (hasTrail(id)) expect(page.moves ?? page.sign).toBeTruthy();
      expect(partsOf(id)).toEqual(expect.arrayContaining(['food', 'home', 'fact']));
    }
    for (const id of Object.keys(GAITS)) expect(trackOf(id)).toBeDefined();
  });
});

describe('those who ask for help', () => {
  it('are three different animals that are about, with a kind each while there are three kinds', () => {
    for (const seed of SEEDS)
      for (const step of STEPS)
        for (const kept of [NOTHING, play(5, seed), play(24, seed)]) {
          const needs = deal(kept, step, createRng(seed));
          expect(needs).toHaveLength(3);
          expect(new Set(needs.map(({ id }) => id)).size).toBe(3);
          const about = aboutIn(YEAR[step]!.month, YEAR[step]!.dark).map(({ id }) => id);
          for (const { id } of needs) expect(about).toContain(id);
          expect(needs.filter(({ kind }) => kind === 'young').length).toBeLessThanOrEqual(1);
        }
  });

  it('bring what the book lacks while there is any here', () => {
    for (const seed of SEEDS) {
      const kept = play(3, seed);
      for (const step of STEPS)
        expect(deal(kept, step, createRng(seed)).some((need) => brings(kept, need))).toBe(true);
    }
  });

  it('fill all that can be won in the end, and each of the forty is met', () => {
    const kept = play(150, 7);
    const { won, all } = countOf(kept);
    expect(won).toBe(all);
    for (const { id } of CAST)
      for (const part of winnable(id)) expect(hasPart(kept, id, part)).toBe(true);
  });

  it('bring the part however it went, a fact the second time and then no more', () => {
    const need = { id: 'fox', kind: 'tracks' as const };
    expect(brings(NOTHING, need)).toBe(BRINGS.tracks);
    const once = helped(NOTHING, need);
    expect(brings(once, need)).toBe('fact');
    expect(brings(helped(once, need), need)).toBeNull();
  });

  it('grow harder by kind after every second help', () => {
    let kept = NOTHING;
    const levels = Array.from({ length: 5 }, () => {
      const level = levelOf(kept, 'tracks');
      kept = helped(kept, { id: 'fox', kind: 'tracks' });
      return level;
    });
    expect(levels).toEqual([1, 1, 2, 2, 3]);
    expect(levelOf(kept, 'young')).toBe(1);
  });

  it('begin with an easy trail in every season', () => {
    for (const month of [1, 4, 7, 10])
      for (const dark of [false, true])
        expect(opened(NOTHING, month, dark, createRng(3)).needs[0]!.kind).toBe('tracks');
  });

  it('carry over what the draft before kept, and nothing broken', () => {
    const before = JSON.stringify({ met: ['fox', 'dragon'], oaks: 4, lodge: true, lately: [] });
    expect(readKept(null, before)).toMatchObject({ met: ['fox'], oaks: 4, lodge: true, needs: [] });
    expect(readKept('{', before)).toEqual(NOTHING);
    expect(KINDS.length).toBeGreaterThan(3);
  });
});

describe('the trails', () => {
  const ids = Object.keys(GAITS);

  it('go through three clearings, crossed by others, and join from one to the next', () => {
    let crossed = 0;
    let all = 0;
    for (const seed of SEEDS)
      for (const level of LEVELS) {
        const id = ids[(seed * 7 + level) % ids.length]!;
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
        for (const { main } of layTrails(ids[seed % ids.length]!, 1, 4, createRng(seed))) {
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

describe('what the browser kept', () => {
  it('opens a whole forest however little of it makes sense', () => {
    const broken = [
      '{"step":99,"needs":[{"id":"fox","kind":"tracks"}]}',
      '{"step":2,"book":null}',
      '{"step":2,"helps":null,"last":3}',
      '{"step":3,"needs":[{"id":"fox","kind":"unheard"},{"id":"bear","kind":"night"}]}',
      '{"met":null,"book":{"fox":["track","unheard"],"dragon":["fact"]},"helps":{"tracks":2}}',
      '[]',
      'nothing',
    ];
    for (const text of broken) {
      const kept = opened(readKept(text, null), 5, false, createRng(1));
      expect(kept.needs).toHaveLength(3);
      expect(YEAR[kept.step!]).toBeDefined();
      expect(countOf(kept).won).toBe(text.includes('dragon') ? 1 : 0);
    }
  });

  it('begins with an easy trail, and with another two kinds where there are so many', () => {
    for (const seed of SEEDS)
      for (const month of [1, 4, 7, 10]) {
        const { needs } = opened(NOTHING, month, true, createRng(seed));
        expect(needs[0]!.kind).toBe('tracks');
        expect(new Set(needs.map(({ id }) => id)).size).toBe(3);
        expect(new Set(needs.map(({ kind }) => kind)).size).toBeGreaterThan(1);
      }
  });
});

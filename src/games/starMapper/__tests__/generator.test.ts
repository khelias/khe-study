import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../../../curriculum';
import { getPackItems } from '../../../curriculum';
import { ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK } from '../../../curriculum/packs/astronomy/visibleFromEstonia';
import { ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL } from '../../../curriculum/skills/astronomy';
import { restedBy } from '../../../engine/rested';
import { createRng } from '../../../engine/rng';
import { isClosedSetSkill } from '../../../learner/skillClassification';
import type { Constellation } from '../../../types/game';
import { foundIdsFrom, generateStarMapper, hardestAt, isUp } from '../generator';
import { figurePicture } from '../pictures';
import { keepRung, nextRung, RUNG, rungOf, startRung } from '../rungs';
import { estonianLocalToUtc } from '../sky/astro';

const ALL = getPackItems<Constellation>(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id);
const LEO = ALL.find(({ id }) => id === 'leo')!;
const NOON = estonianLocalToUtc(2026, 12, 24, 12);

beforeEach(() => vi.useFakeTimers({ now: NOON }));
afterEach(() => vi.useRealTimers());

const deal = (level: number, seed = 1, context = {}) =>
  generateStarMapper(level, createRng(seed), context);

describe("the round's three figures", () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])(
    'stand clear of the trees tonight, and are different ones, in month %i',
    (month) => {
      for (const day of [1, 10, 20]) {
        vi.setSystemTime(estonianLocalToUtc(2026, month, day, 15));
        for (const level of [1, 6, 9, 12]) {
          const { tasks, others, sceneUtc } = deal(level, month * 31 + day);
          expect(new Set(tasks.map(({ constellation }) => constellation.id)).size).toBe(3);
          for (const { constellation } of tasks) {
            expect(isUp(constellation, sceneUtc)).toBe(true);
            expect(others).toContain(constellation);
          }
          expect(others.filter(({ difficulty }) => difficulty === 'easy').length).toBeGreaterThan(
            4,
          );
        }
      }
    },
  );

  it('are all carried home at first, and from level 6 on two are looked for', () => {
    const kinds = (level: number) => deal(level).tasks.map(({ kind }) => kind);
    expect(kinds(1)).toEqual(['carry', 'carry', 'carry']);
    expect(kinds(5)).toEqual(['carry', 'carry', 'carry']);
    expect(kinds(6)).toEqual(['carry', 'find', 'find']);
    expect(kinds(20)).toEqual(['carry', 'find', 'find']);
  });

  it('are carried only where there is a picture to carry, alive and as glass', () => {
    for (const { id, difficulty } of ALL) {
      expect(figurePicture(id) !== undefined, id).toBe(difficulty === 'easy');
      expect(figurePicture(id, true) !== undefined, id).toBe(difficulty === 'easy');
    }
    for (let seed = 0; seed < 30; seed++)
      expect(deal(14, seed).tasks[0]!.constellation.difficulty).toBe('easy');
  });

  it('start farther from their stars from level 3 on, on either side', () => {
    const turns = (level: number) =>
      Array.from({ length: 20 }, (_, seed) => deal(level, seed).tasks[0]!.turn);
    expect(Math.max(...turns(2).map(Math.abs))).toBeLessThan(Math.min(...turns(3).map(Math.abs)));
    expect(new Set(turns(1).map(Math.sign))).toEqual(new Set([1, -1]));
    expect([deal(2).lit, deal(3).lit]).toEqual(['always', 'near']);
  });

  it('bring the medium ones at level 9 and the hard ones at 12', () => {
    expect([8, 9, 11, 12].map(hardestAt)).toEqual(['easy', 'medium', 'medium', 'hard']);
  });

  it('leave one that went wrong but is not up tonight for its season', () => {
    const rested = restedBy((id) => (id === 'leo' ? -1 : 0), true);
    expect(isUp(LEO, deal(1).sceneUtc)).toBe(false);
    for (let seed = 0; seed < 10; seed++)
      expect(deal(1, seed, { rested }).tasks.map((t) => t.constellation.id)).not.toContain('leo');
    vi.setSystemTime(estonianLocalToUtc(2026, 4, 10, 12));
    expect(deal(1, 1, { rested }).tasks[0]!.constellation.id).toBe('leo');
  });

  it('come with those found before, as earlier versions of the game stored them', () => {
    const fact = (correct: number) => ({ attempts: 1, correct, avgResponseMs: 1000, lastSeen: 0 });
    const skillChallenge = { factsKnown: { lyra: fact(1), leo: fact(0) } };
    expect(foundIdsFrom({ skillChallenge })).toEqual(['lyra']);
    expect(deal(1, 1, { skillChallenge }).foundIds).toEqual(['lyra']);
    expect(isClosedSetSkill(ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL.id)).toBe(true);
  });
});

describe('how little a finding task shows', () => {
  it('begins where the level does and moves by how the child finds', () => {
    expect([6, 7, 8, 9, 10, 20].map(startRung)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(nextRung(RUNG.pattern, true)).toBe(RUNG.dots);
    expect(nextRung(RUNG.pattern, false)).toBe(RUNG.lines);
    expect(nextRung(RUNG.lines, false)).toBe(RUNG.lines);
    expect(nextRung(RUNG.plain, true)).toBe(RUNG.plain);
  });

  it('is kept for each learner until the level starts elsewhere', () => {
    keepRung('mari', RUNG.pattern, RUNG.plain);
    expect(rungOf('mari', RUNG.pattern)).toBe(RUNG.plain);
    expect(rungOf('jaan', RUNG.pattern)).toBe(RUNG.pattern);
    expect(rungOf('mari', RUNG.dots)).toBe(RUNG.dots);
  });
});

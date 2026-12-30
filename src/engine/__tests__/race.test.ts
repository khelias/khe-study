import { describe, expect, it } from 'vitest';
import { buildFactForOperator, buildFactPool } from '../factDrill';
import {
  answerFact,
  byPair,
  factName,
  firstRung,
  isAhead,
  isLost,
  isWon,
  nextRung,
  paceOf,
  pairOf,
  RACE_S,
  RIVALS,
  STONES,
  stonesFor,
  rivalAt,
  runOn,
  startRace,
  STUMBLE_S,
  type Race,
} from '../race';
import type { FactStats } from '../../learner/types';
import { createRng } from '../rng';

const start = (rung = 0, seed = 1): Race =>
  startRace(buildFactForOperator('×', [3, 7], [2, 10], createRng(seed)), rung, createRng(seed));

describe('the rivals', () => {
  it('get faster one by one, and the fox comes back faster still', () => {
    const answers = Array.from({ length: 14 }, (_, rung) => rivalAt(rung).answers);
    expect([...answers].sort((a, b) => a - b)).toEqual(answers);
    expect(new Set(answers).size).toBe(14);
    expect(rivalAt(RIVALS.length + 2).animal).toBe('fox');
  });

  it('begin further on for an older child', () => {
    expect(([undefined, 0, 1, 2, 3, 4] as const).map(firstRung)).toEqual([0, 0, 0, 1, 2, 3]);
  });

  it('change with how the race went', () => {
    expect(nextRung(3, true, 0.9)).toBe(4);
    expect(nextRung(3, true, 0.5)).toBe(5);
    expect(nextRung(3, false, 1)).toBe(2);
    expect(nextRung(0, false, 1)).toBe(0);
  });
});

describe('a race', () => {
  it('is won by as many right answers as the rival needs', () => {
    const rng = createRng(2);
    let race = start(1);
    for (let i = 0; i < 8; i++) {
      expect(isWon(race)).toBe(false);
      const before = factName(race.fact);
      race = answerFact(race, race.fact.answer, rng);
      expect(factName(race.fact)).not.toBe(before);
    }
    expect(isWon(race)).toBe(true);
  });

  it('gives an even pace the same leaps a minute against the snail and the fox', () => {
    const every = 1.5;
    const paces = [0, RIVALS.length + 2].map((rung) => {
      const rng = createRng(3);
      let race = answerFact(start(rung), 21, rng);
      while (!isWon(race)) race = answerFact(runOn(race, every, rng), race.fact.answer, rng);
      return paceOf(race);
    });
    expect(paces).toEqual([40, 40]);
  });

  it('knows who is ahead, also while nobody answers', () => {
    const race = answerFact(start(), 21, createRng(1));
    expect(isAhead(race)).toBe(true);
    expect(isAhead(runOn(race, 20, createRng(1)))).toBe(false);
  });

  it('is lost when the rival is there first', () => {
    let race = start();
    for (let s = 0; s < RACE_S - 1; s++) race = runOn(race, 1, createRng(1));
    expect(isLost(race)).toBe(false);
    expect(isLost(runOn(race, 1.5, createRng(1)))).toBe(true);
  });

  it('stumbles over a wrong answer, and the missed fact comes back after two others', () => {
    const rng = createRng(4);
    let race = start();
    const missed = factName(race.fact);
    race = answerFact(race, race.fact.answer + 1, rng);
    expect(race).toMatchObject({ leaps: 0, stumble: STUMBLE_S });
    expect(factName(race.fact)).toBe(missed);
    race = runOn(race, STUMBLE_S, rng);
    // At the start there is nothing to fall back to.
    expect(race.leaps).toBe(0);
    const asked: string[] = [];
    for (let i = 0; i < 4; i++) {
      asked.push(factName(race.fact));
      race = answerFact(race, race.fact.answer, rng);
    }
    expect(asked.indexOf(missed)).toBe(2);
  });

  it('goes a leap back after a wrong stone, so tapping anything wins no race', () => {
    const rng = createRng(4);
    let race = answerFact(start(), 21, rng);
    race = answerFact(race, race.fact.answer, rng);
    const { leaps } = race;
    race = answerFact(race, race.fact.answer + 1, rng);
    expect(race.leaps).toBe(leaps);
    expect(runOn(race, STUMBLE_S, rng).leaps).toBe(leaps - 1);

    let blind = start(0, 9);
    const taps = createRng(5);
    for (let s = 0; s < RACE_S && !isWon(blind); s += 0.5) {
      if (blind.stumble <= 0)
        blind = answerFact(blind, blind.stones[Math.floor(taps() * STONES)]!, rng);
      blind = runOn(blind, 0.5, rng);
    }
    expect(isWon(blind)).toBe(false);
  });

  it('lays three different stones with the answer among them, for every fact there is', () => {
    const rng = createRng(8);
    // As the eight bindings ask them (`factDrill/generator.ts`).
    const asked = [
      ['×', [2, 10]],
      ['÷', [2, 10]],
      ['+', [1, 50]],
      ['−', [1, 100]],
    ] as const;
    for (const [op, [from, to]] of asked) {
      for (const pair of buildFactPool([from, to])) {
        const fact = buildFactForOperator(op, pair, [from, to], rng);
        const stones = stonesFor(fact, rng);
        expect(new Set(stones).size, factName(fact)).toBe(STONES);
        expect(stones).toContain(fact.answer);
        expect(Math.min(...stones)).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('knows a subtraction and a division by their pairs', () => {
    for (const op of ['−', '÷', '+'] as const) {
      const rng = createRng(6);
      let race = startRace(buildFactForOperator(op, [2, 5], [1, 10], rng), 0, rng);
      for (let i = 0; i < 40; i++) {
        const before = factName(race.fact);
        race = answerFact(race, race.fact.answer, rng);
        expect(factName(race.fact)).not.toBe(before);
        expect(race.fact.opSymbol).toBe(op);
      }
    }
  });

  it('asks a fact the learner keeps missing more often than one learnt, by its name as asked', () => {
    const stats = (correct: number): FactStats => ({
      attempts: 4,
      correct,
      avgResponseMs: 2000,
      lastSeen: 0,
    });
    for (const [op, missed, learnt] of [
      ['×', '7×3', '2×4'],
      ['÷', '21÷7', '8÷4'],
    ] as const) {
      // Most of the pool is not met yet.
      const factsKnown = { [missed]: stats(0), [learnt]: stats(4) };
      const rng = createRng(9);
      let race = startRace(buildFactForOperator(op, [2, 2], [2, 10], rng), 0, rng);
      const asked = new Map<string, number>();
      for (let i = 0; i < 2000; i++) {
        race = answerFact(race, race.fact.answer, rng, { factsKnown });
        const key = pairOf(race.fact);
        asked.set(key, (asked.get(key) ?? 0) + 1);
      }
      expect(asked.get('3x7') ?? 0, op).toBeGreaterThan(2 * (asked.get('2x4') ?? 0));
      expect(asked.get('2x4'), op).toBeGreaterThan(0);
    }
  });

  it('reads a record of either order and of another game under one pair', () => {
    const one = { attempts: 2, correct: 1, avgResponseMs: 1000, lastSeen: 5 };
    const tally = { attempts: 2, correct: 1 };
    expect(byPair({ '7×3': one, '3×7': one, '3x7': one, '3+7': one }, '×')).toEqual({
      '3x7': { attempts: 6, correct: 3 },
    });
    expect(byPair({ '10−3': one, '21÷7': one }, '−')).toEqual({ '3x10': tally });
    expect(byPair({ '21÷7': one, '21÷3': one, '7÷0': one, '3x7': one }, '÷')).toEqual({
      '3x7': { attempts: 4, correct: 2 },
    });
  });
});

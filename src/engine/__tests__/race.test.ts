import { describe, expect, it } from 'vitest';
import { buildFactForOperator, buildFactPool } from '../factDrill';
import {
  answerFact,
  factName,
  firstRung,
  isAhead,
  isLost,
  isWon,
  nextRung,
  paceOf,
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
});

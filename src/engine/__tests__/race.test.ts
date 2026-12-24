import { describe, expect, it } from 'vitest';
import { buildFactForOperator } from '../factDrill';
import {
  answerFact,
  factName,
  firstRung,
  isAhead,
  isLost,
  isWon,
  nextRung,
  RACE_S,
  RIVALS,
  rivalAt,
  runOn,
  startRace,
  STUMBLE_S,
  type Race,
} from '../race';
import { createRng } from '../rng';

const start = (rung = 0, seed = 1): Race =>
  startRace(buildFactForOperator('×', [3, 7], [2, 10], createRng(seed)), rung);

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
    const asked: string[] = [];
    for (let i = 0; i < 4; i++) {
      asked.push(factName(race.fact));
      race = answerFact(race, race.fact.answer, rng);
    }
    expect(asked.indexOf(missed)).toBe(2);
  });

  it('knows a subtraction and a division by their pairs', () => {
    for (const op of ['−', '÷', '+'] as const) {
      const rng = createRng(6);
      let race = startRace(buildFactForOperator(op, [2, 5], [1, 10], rng), 0);
      for (let i = 0; i < 40; i++) {
        const before = factName(race.fact);
        race = answerFact(race, race.fact.answer, rng);
        expect(factName(race.fact)).not.toBe(before);
        expect(race.fact.opSymbol).toBe(op);
      }
    }
  });
});

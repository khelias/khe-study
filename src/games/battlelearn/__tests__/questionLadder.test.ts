import { afterEach, describe, expect, it } from 'vitest';
import {
  MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK,
  MATH_BATTLELEARN_MULTIPLICATION_PACK,
  MATH_BATTLELEARN_PACK,
  getShipStories,
} from '../../../curriculum/packs/math/battlelearn';
import type { StoryOp } from '../../../curriculum/packs/math/shipStories';
import { generateBattleLearn } from '../generator';
import { dealQuestion, generateBattleLearnQuestion } from '../questions';
import { nothingMet } from '../../../engine/rested';
import { createRng } from '../../../engine/rng';
import { setLocale } from '../../../i18n';

const LEVELS = Array.from({ length: 20 }, (_, i) => i + 1);

/** Many questions of a pack at a level, with their right answers and the numbers in the words. */
const asked = (pack: typeof MATH_BATTLELEARN_PACK, level: number, times = 200) => {
  const rng = createRng(level * 7919);
  return Array.from({ length: times }, () => {
    const question = dealQuestion(pack.items, level, rng, nothingMet());
    return {
      ...question,
      answer: Number(question.options[question.correctIndex]),
      numbers: (question.prompt.match(/\d+/g) ?? []).map(Number),
    };
  });
};

const WORK: Record<StoryOp, (a: number, b: number, c: number, d: number) => number> = {
  'a+b': (a, b) => a + b,
  'a-b': (a, b) => a - b,
  'a+b+c': (a, b, c) => a + b + c,
  'a+b-c': (a, b, c) => a + b - c,
  'a-b-c': (a, b, c) => a - b - c,
  'a-b+c': (a, b, c) => a - b + c,
  'a+(a+b)': (a, b) => a + (a + b),
  'a*b': (a, b) => a * b,
  'a/b': (a, b) => a / b,
  'a*b+c': (a, b, c) => a * b + c,
  'a*b-c': (a, b, c) => a * b - c,
  'c-a*b': (a, b, c) => c - a * b,
  'b+a*b': (a, b) => b + a * b,
  'a/b-c': (a, b, c) => a / b - c,
  'a*b+c*d': (a, b, c, d) => a * b + c * d,
};

describe('what the ships ask', () => {
  afterEach(() => setLocale('et'));

  it.each(['et', 'en'] as const)('answers every word problem right in %s', (locale) => {
    setLocale(locale);
    const stories = getShipStories(MATH_BATTLELEARN_PACK.items);
    const told = new Set<string>();
    for (const level of LEVELS)
      for (const { prompt, story, answer, numbers, options } of asked(
        MATH_BATTLELEARN_PACK,
        level,
      )) {
        expect(new Set(options).size, prompt).toBe(4);
        for (const option of options) expect(Number(option), prompt).toBeGreaterThan(0);
        if (!story) continue;
        told.add(story);
        const { op, text } = stories.find(({ id }) => id === story)!;
        const names = text[locale].match(/\{[abcd]\}/g)!;
        const [a = 0, b = 0, c = 0, d = 0] = ['{a}', '{b}', '{c}', '{d}'].map(
          (name) => numbers[names.indexOf(name)],
        );
        expect(answer, prompt).toBe(WORK[op](a, b, c, d));
        // "1 laev" is another form of the word.
        for (const n of numbers) expect(n, prompt).toBeGreaterThan(1);
        expect(prompt.length, prompt).toBeLessThanOrEqual(82);
      }
    expect(told.size).toBe(stories.length);
  });

  it('answers bare sums right', () => {
    for (const level of LEVELS)
      for (const { prompt, answer, story, shipsToCount } of asked(
        level % 2 ? MATH_BATTLELEARN_PACK : MATH_BATTLELEARN_MULTIPLICATION_PACK,
        level,
      )) {
        if (story || shipsToCount) continue;
        const [left = '', right = ''] = prompt.replace('?', String(answer)).split(' = ');
        const [a = 0, sign, b = 0] = left.split(' ').map((part) => Number(part) || part);
        const done: Record<string, number> = {
          '+': +a + +b,
          '−': +a - +b,
          '×': +a * +b,
          '÷': +a / +b,
        };
        expect(done[String(sign)], prompt).toBe(Number(right));
      }
  });

  it('goes from counting to one step, two steps, tables, and two steps with them', () => {
    const at = (level: number) => asked(MATH_BATTLELEARN_PACK, level);
    expect(at(1).every(({ story, answer }) => !story && answer <= 5)).toBe(true);
    for (const { answer, numbers, prompt } of at(4)) {
      expect(answer, prompt).toBeLessThanOrEqual(10);
      expect(Math.max(...numbers), prompt).toBeLessThanOrEqual(10);
    }
    for (const { answer } of at(8)) expect(answer).toBeLessThanOrEqual(20);
    for (const level of [9, 12, 13, 17, 20])
      for (const { answer, prompt } of at(level)) expect(answer, prompt).toBeLessThanOrEqual(150);
    expect(at(12).some(({ answer }) => answer > 50)).toBe(true);
  });

  it('keeps a multiplication game to its own tables, in words too', () => {
    for (const [pack, tables] of [
      [MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK, { 1: [2], 5: [2, 5], 20: [2, 3, 4, 5] }],
      [MATH_BATTLELEARN_MULTIPLICATION_PACK, { 1: [2, 10], 9: [2, 3, 4, 5, 10] }],
    ] as const)
      for (const [level, opened] of Object.entries(tables))
        for (const { prompt, story, numbers, answer } of asked(pack, Number(level))) {
          const shares =
            prompt.includes('÷') ||
            getShipStories(pack.items).find(({ id }) => id === story)?.op === 'a/b';
          const factors = shares ? [answer, Math.max(...numbers) / answer] : numbers;
          expect(
            factors.some((n) => (opened as readonly number[]).includes(n)),
            prompt,
          ).toBe(true);
        }
  });

  it('never asks the same question twice in a row', () => {
    for (const level of LEVELS) {
      const rng = createRng(level);
      let board = generateBattleLearn(level, rng);
      for (let i = 0; i < 60; i++) {
        const next = generateBattleLearnQuestion(board, level, rng);
        const { prompt, shipsToCount } = board.question;
        expect(next.question).not.toMatchObject({ prompt, shipsToCount });
        expect(next).toMatchObject({ uid: board.uid, ships: board.ships });
        board = next;
      }
    }
  });

  it('tells no word problem to a child who does not read, at any level of any game of ships', () => {
    for (const { id } of [
      MATH_BATTLELEARN_PACK,
      MATH_BATTLELEARN_MULTIPLICATION_PACK,
      MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK,
    ])
      for (const level of LEVELS) {
        const rng = createRng(level);
        let board = generateBattleLearn(level, rng, { contentPackId: id, stage: 0 });
        for (let i = 0; i < 40; i++) {
          expect(board.question.story, `${id} ${level}`).toBeUndefined();
          board = generateBattleLearnQuestion(board, level, rng, {
            contentPackId: id,
            stage: 0,
          });
        }
      }
    // One who reads gets them.
    const told = Array.from({ length: 20 }, (_, seed) =>
      generateBattleLearn(3, createRng(seed * 7919), { stage: 1 }),
    );
    expect(told.some(({ question }) => question.story)).toBe(true);
  });

  it('tells no word problem twice in a round', () => {
    for (const level of LEVELS) {
      const rng = createRng(level * 7919);
      const rested = nothingMet();
      let board = generateBattleLearn(level, rng, { rested });
      const told: string[] = [];
      for (let i = 0; i < 5; i++) {
        if (board.question.story) told.push(board.question.story);
        board = generateBattleLearnQuestion(board, level, rng, { rested });
      }
      expect(new Set(told).size, `level ${level}`).toBe(told.length);
    }
  });

  it('counts a different number of ships from one time to the next', () => {
    const rng = createRng(1);
    const counts = Array.from({ length: 200 }, () => generateBattleLearn(1, rng).question)
      .map(({ shipsToCount, options, correctIndex }) => {
        if (shipsToCount !== undefined) expect(options[correctIndex]).toBe(String(shipsToCount));
        return shipsToCount;
      })
      .filter((count) => count !== undefined);
    expect([...new Set(counts)].sort()).toEqual([2, 3, 4, 5]);
  });

  it('goes on asking to count the ships when every count has been met', () => {
    const rng = createRng(7919);
    const rested = nothingMet();
    let board = generateBattleLearn(1, rng, { rested });
    let counted = 0;
    for (let i = 0; i < 80; i++) {
      board = generateBattleLearnQuestion(board, 1, rng, { rested });
      if (board.question.shipsToCount !== undefined) counted += 1;
    }
    expect(counted).toBeGreaterThan(15);
  });
});

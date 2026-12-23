import { describe, expect, it, vi } from 'vitest';
import * as pack from '../../../curriculum/packs/math/battlelearn';
import { generateBattleLearn } from '../generator';
import { generateBattleLearnQuestion, generateBattleLearnQuestionForStage } from '../questions';
import { createRng } from '../../../engine/rng';

vi.mock('../../../curriculum/packs/math/battlelearn', async (importOriginal) => {
  const actual = await importOriginal<typeof pack>();
  return { ...actual, getBattleLearnQuestionStage: vi.fn(actual.getBattleLearnQuestionStage) };
});

describe('BattleLearn questions on the level ladder', () => {
  const items = pack.MATH_BATTLELEARN_PACK.items;

  it.each([
    [1, 'starter', 1],
    [5, 'starter', 5],
    [6, 'advanced', 1],
    [20, 'advanced', 15],
  ] as const)('level %i asks from the %s track at stage level %i', (level, track, stageLevel) => {
    for (const flow of ['initial', 'followup'] as const) {
      vi.mocked(pack.getBattleLearnQuestionStage).mockClear();
      generateBattleLearnQuestionForStage(items, flow, level, createRng(level), 6);
      expect(pack.getBattleLearnQuestionStage).toHaveBeenCalledWith(items, flow, track, stageLevel);
    }
  });

  it('never asks the same question twice in a row', () => {
    for (let level = 1; level <= 20; level++) {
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

  it('names squares as the board does, in the question and its answers', () => {
    const rng = createRng(3);
    let board = generateBattleLearn(12, rng);
    let asked = 0;
    for (let i = 0; i < 400; i++) {
      board = generateBattleLearnQuestion(board, 12, rng);
      const { prompt, options } = board.question;
      expect(prompt).not.toMatch(/[A-H]-\d/);
      if (!prompt.includes('Kuhu')) continue;
      asked += 1;
      expect(new Set(options).size).toBe(4);
      for (const option of options) expect(option).toMatch(/^[A-G][1-7]$/);
    }
    expect(asked).toBeGreaterThan(0);
  });
});

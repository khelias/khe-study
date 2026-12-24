import { describe, it, expect } from 'vitest';
import { validateShapeDash } from '../shapeDash/validator';
import { validateBattleLearn } from '../battlelearn/validator';
import type { BattleLearnProblem } from '../../types/game';

describe('validateBattleLearn', () => {
  it('should return true for correct answer index', () => {
    const problem: BattleLearnProblem = {
      type: 'battlelearn',
      uid: 'test-1',
      gridSize: 5,
      cellGrid: [],
      ships: [],
      revealed: [],
      cones: 0,
      question: {
        prompt: 'What is 2 + 3?',
        options: ['4', '5', '6', '7'],
        correctIndex: 1,
      },
      gameWon: false,
    };

    expect(validateBattleLearn(problem, 1)).toBe(true);
  });

  it('should return false for incorrect answer index', () => {
    const problem: BattleLearnProblem = {
      type: 'battlelearn',
      uid: 'test-2',
      gridSize: 5,
      cellGrid: [],
      ships: [],
      revealed: [],
      cones: 0,
      question: {
        prompt: 'What is 2 + 3?',
        options: ['4', '5', '6', '7'],
        correctIndex: 1,
      },
      gameWon: false,
    };

    expect(validateBattleLearn(problem, 0)).toBe(false);
    expect(validateBattleLearn(problem, 2)).toBe(false);
    expect(validateBattleLearn(problem, 3)).toBe(false);
  });

  it('should return false for non-number answer', () => {
    const problem: BattleLearnProblem = {
      type: 'battlelearn',
      uid: 'test-3',
      gridSize: 5,
      cellGrid: [],
      ships: [],
      revealed: [],
      cones: 0,
      question: {
        prompt: 'What is 2 + 3?',
        options: ['4', '5', '6', '7'],
        correctIndex: 1,
      },
      gameWon: false,
    };

    expect(validateBattleLearn(problem, '1')).toBe(false);
    expect(validateBattleLearn(problem, null)).toBe(false);
    expect(validateBattleLearn(problem, undefined)).toBe(false);
    expect(validateBattleLearn(problem, {})).toBe(false);
  });

  it('should return false for wrong problem type', () => {
    const problem = {
      type: 'word_builder' as const,
      uid: 'test-4',
      target: 'test',
      emoji: '🎯',
      shuffled: [],
    };

    expect(validateBattleLearn(problem, 1)).toBe(false);
  });
});

describe('validateShapeDash', () => {
  const shapeDashProblem = {
    type: 'shape_dash' as const,
    uid: 'test-1',
    scrollSpeed: 150,
    stretches: [],
    nuts: [],
    gates: [],
    nest: 0,
  };

  it('should return true for the right shape', () => {
    expect(validateShapeDash(shapeDashProblem, true)).toBe(true);
  });

  it('should return false for a wrong shape', () => {
    expect(validateShapeDash(shapeDashProblem, false)).toBe(false);
  });

  it('should return false for wrong problem type', () => {
    expect(
      validateShapeDash(
        { type: 'word_builder', uid: 'x', target: 'x', emoji: 'x', shuffled: [] },
        true,
      ),
    ).toBe(false);
  });
});

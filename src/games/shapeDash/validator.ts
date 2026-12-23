import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/**
 * The view judges a gate itself and calls onAnswer with whether the shape was right.
 */
export const validateShapeDash: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => {
  if (problem.type !== 'shape_dash') return false;
  return userAnswer === true;
};

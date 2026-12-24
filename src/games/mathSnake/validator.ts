import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The meadow judges each bite itself and calls onAnswer with whether it fits. */
export const validateMathSnake: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => {
  if (problem.type !== 'math_snake') return false;
  return userAnswer === true;
};

import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The view judges a grab itself and calls onAnswer with whether it was right. */
export const validateCompareSizes: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => {
  if (problem.type !== 'compare_sizes') return false;
  return userAnswer === true;
};

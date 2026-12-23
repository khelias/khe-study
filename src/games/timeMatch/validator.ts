import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The view judges the hands itself and calls onAnswer with whether they were right. */
export const validateTimeMatch: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => {
  if (problem.type !== 'time_match') return false;
  return userAnswer === true;
};

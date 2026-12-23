import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The view hears the song through itself and calls onAnswer with whether it fits. */
export const validatePattern: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => {
  if (problem.type !== 'pattern') return false;
  return userAnswer === true;
};

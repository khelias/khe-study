import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The view judges a heap itself and calls onAnswer with whether it was right. */
export const validateSentenceLogic: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => {
  if (problem.type !== 'sentence_logic') return false;
  return userAnswer === true;
};

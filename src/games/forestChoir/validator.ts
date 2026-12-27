import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The view judges a touch itself and calls onAnswer with whether the task was done. */
export const validateForestChoir: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => problem.type === 'forest_choir' && userAnswer === true;

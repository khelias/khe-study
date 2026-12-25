import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The view judges a pick itself and calls onAnswer with whether it was right. */
export const validateOwnForest: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => problem.type === 'own_forest' && userAnswer === true;

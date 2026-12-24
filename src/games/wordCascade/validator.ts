import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The fall judges each leaf itself and calls onAnswer with whether it fits. */
export const validateWordCascade: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => problem.type === 'word_cascade' && userAnswer === true;

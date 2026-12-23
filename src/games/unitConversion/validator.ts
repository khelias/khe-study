import type { Problem } from '../../types/game';
import type { AnswerValidator } from '../registry';

/** The view measures the bridge itself and calls onAnswer with whether it held. */
export const validateUnitConversion: AnswerValidator = (
  problem: Problem,
  userAnswer: unknown,
): boolean => {
  if (problem.type !== 'unit_conversion') return false;
  return userAnswer === true;
};

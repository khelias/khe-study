import type { AnswerValidator } from '../registry';

/** The view sees itself whether a track is cleared, and calls onAnswer with it. */
export const validateLallipall: AnswerValidator = (problem, userAnswer) =>
  problem.type === 'lallipall' && userAnswer === true;

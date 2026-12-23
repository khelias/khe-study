import type { AnswerValidator } from '../registry';

/** The view judges each board itself and says whether the child won it. */
export const validateHiddenPairs: AnswerValidator = (_problem, userAnswer) => userAnswer === true;

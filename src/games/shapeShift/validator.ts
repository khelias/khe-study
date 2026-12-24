import type { AnswerValidator } from '../registry';

/** The view judges a figure as it is built (`makes` in `src/engine/blocks.ts`). */
export const validateShapeShift: AnswerValidator = () => false;

import { clamp } from './clamp';

/** From 0 to 1, slow at both ends. */
export const smooth = (part: number): number => {
  const p = clamp(part, 0, 1);
  return p * p * (3 - 2 * p);
};

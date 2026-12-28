import { clamp } from './clamp';

/** From 0 to 1, slow only as it sets off. */
export const setsOff = (part: number): number => {
  const p = clamp(part, 0, 1);
  return (p < 0.3 ? (p * p) / 0.6 : p - 0.15) / 0.85;
};

/** From 0 to 1, slow at both ends. */
export const smooth = (part: number): number => {
  const p = clamp(part, 0, 1);
  return p * p * (3 - 2 * p);
};

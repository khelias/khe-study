/**
 * How little a finding task shows. The approved draft moves it by how the child finds, for as long as
 * the app is open; the level stays (ADR 0005 point 3).
 */
import { clamp } from '../../utils/clamp';

/**
 * `lines`: every figure's lines are in the sky. `pattern`: only its stars stand out, and the picture of
 * what to look for has the lines. `dots`: the picture has none either. `plain`: the sky as it is.
 */
export const RUNG = { lines: 0, pattern: 1, dots: 2, plain: 3 } as const;

export const startRung = (level: number): number =>
  level >= 10 ? RUNG.plain : level >= 8 ? RUNG.dots : RUNG.pattern;

/** Found at once goes up; after a wrong one or the lamp it goes down. */
export const nextRung = (rung: number, atOnce: boolean): number =>
  clamp(rung + (atOnce ? 1 : -1), RUNG.lines, RUNG.plain);

const reached = new Map<string, { from: number; rung: number }>();

/** Where this learner is now; a level that starts elsewhere begins anew. */
export const rungOf = (learnerId: string, from: number): number => {
  const held = reached.get(learnerId);
  return held?.from === from ? held.rung : from;
};

export const keepRung = (learnerId: string, from: number, rung: number): void => {
  reached.set(learnerId, { from, rung });
};

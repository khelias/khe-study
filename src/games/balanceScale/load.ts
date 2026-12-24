import type { BalanceScaleProblem } from '../../types/game';
import { panSums } from './generator';

/** As many pieces as a child may lay on the pan; every answer of every level needs fewer or as many. */
export const MOST_PIECES = 6;

/** Pieces that go on with one tap: at more than one equal unknown each weight is laid for all of them. */
export const piecesPerWeight = (problem: BalanceScaleProblem): number =>
  problem.display.hidden.count;

export const isPanFull = (problem: BalanceScaleProblem, load: readonly number[]): boolean =>
  (load.length + 1) * piecesPerWeight(problem) > MOST_PIECES;

/** How much heavier the child's pan is than the other: 0 is level, below 0 too light. */
export function overweight(problem: BalanceScaleProblem, load: readonly number[]): number {
  const { left, right } = panSums(
    problem,
    load.reduce((sum, weight) => sum + weight, 0),
  );
  return problem.display.hidden.side === 'left' ? left - right : right - left;
}

/** The beam's angle in degrees for a difference; it grows with it, so the child sees how far off. */
export const tiltFor = (difference: number): number =>
  Math.sign(difference) * Math.min(14, 3.5 + Math.abs(difference) * 1.4);

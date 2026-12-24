import { describe, expect, it } from 'vitest';
import {
  MATH_BALANCE_EQUATIONS_PACK,
  type BalanceEquationProgressionItem,
} from '../../../curriculum/packs/math/balance_equations';
import type { BalanceScaleProblem } from '../../../types/game';
import { isPanFull, MOST_PIECES, overweight, tiltFor } from '../load';

const problem = (over: Partial<BalanceScaleProblem['display']> = {}): BalanceScaleProblem => ({
  type: 'balance_scale',
  display: { left: [4, 3], right: [2], hidden: { side: 'right', count: 1 }, ...over },
  answer: 5,
  weights: [1, 2, 5],
  uid: 'task',
});

/** The fewest weights that make `answer`. */
function fewest(answer: number, weights: readonly number[]): number {
  const best = [0];
  for (let sum = 1; sum <= answer; sum++) {
    best[sum] = 1 + Math.min(...weights.map((w) => (w <= sum ? best[sum - w]! : Infinity)));
  }
  return best[answer]!;
}

/** Every weight an unknown can have at a stage. */
function answers(stage: BalanceEquationProgressionItem): readonly number[] {
  if (stage.answers) return stage.answers;
  const [low, high] =
    stage.hiddenWeights === 2
      ? [Math.ceil(stage.minSum / 2), Math.floor(stage.maxSum / 2)]
      : [stage.minVisibleWeight, stage.maxSum - stage.minVisibleWeight];
  return Array.from({ length: high - low + 1 }, (_, i) => low + i);
}

describe('the load on the pan', () => {
  it.each(MATH_BALANCE_EQUATIONS_PACK.items)(
    'can be built for every answer from level $minLevel within the pan',
    (stage) => {
      for (const answer of answers(stage)) {
        expect(fewest(answer, stage.weights) * stage.hiddenWeights).toBeLessThanOrEqual(
          MOST_PIECES,
        );
      }
    },
  );

  it('says how much too heavy or too light the pan is, on either side', () => {
    expect(overweight(problem(), [5])).toBe(0);
    expect(overweight(problem(), [2, 2])).toBe(-1);
    const leftShort = problem({ left: [2], right: [4, 3], hidden: { side: 'left', count: 1 } });
    expect(overweight(leftShort, [5, 1])).toBe(1);
  });

  it('counts each weight twice at two equal unknowns, and fills up by pairs', () => {
    const pairs = problem({ left: [7, 5, 4], right: [], hidden: { side: 'right', count: 2 } });
    expect(overweight(pairs, [5, 2, 1])).toBe(0);
    expect(isPanFull(pairs, [5, 2])).toBe(false);
    expect(isPanFull(pairs, [5, 2, 1])).toBe(true);
    expect(isPanFull(problem(), [1, 1, 1, 1, 1])).toBe(false);
    expect(isPanFull(problem(), [1, 1, 1, 1, 1, 1])).toBe(true);
  });

  it('tips further the bigger the difference, up to the most the pans have room for', () => {
    expect(tiltFor(0)).toBe(0);
    expect(tiltFor(-1)).toBe(-tiltFor(1));
    expect(tiltFor(3)).toBeGreaterThan(tiltFor(1));
    expect(tiltFor(40)).toBe(14);
  });
});

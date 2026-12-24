import { getPackItems } from '../../curriculum';
import {
  MATH_BALANCE_EQUATIONS_PACK,
  getBalanceEquationProgression,
  type BalanceEquationProgressionItem,
} from '../../curriculum/packs/math/balance_equations';
import { leastMet, nothingMet } from '../../engine/rested';
import { getRandom, randomInt, uid } from '../../engine/rng';
import type { BalanceScaleProblem, GeneratorContext, RngFunction } from '../../types/game';

/** `total` as `count` weights, each at least `min`. */
const splitWeights = (rng: RngFunction, total: number, count: number, min: number): number[] => {
  const weights: number[] = [];
  let rest = total;
  for (let left = count; left > 1; left--) {
    const weight = randomInt(min, rest - (left - 1) * min, rng);
    weights.push(weight);
    rest -= weight;
  }
  weights.push(rest);
  return weights;
};

/** What a pan of six pieces can always be loaded to: 10 + 10 + 5 + 2 + 2. */
const MOST_TO_BUILD = 29;

/** A weight of the times tables, of ten or more, that leaves room for another on the pan. */
function productBelow(most: number, rng: RngFunction): { weight: number; mark: string } {
  for (;;) {
    const [a, b] = [randomInt(2, 9, rng), randomInt(2, 9, rng)];
    if (a * b >= 10 && a * b <= most) return { weight: a * b, mark: `${a} × ${b}` };
  }
}

/** Each pan's sum when every unknown weighs `weight`. */
export function panSums(
  problem: BalanceScaleProblem,
  weight: number,
): { left: number; right: number } {
  const { left, right, hidden } = problem.display;
  const sum = (weights: number[]) => weights.reduce((a, b) => a + b, 0);
  const unknown = hidden.count * weight;
  return {
    left: sum(left) + (hidden.side === 'left' ? unknown : 0),
    right: sum(right) + (hidden.side === 'right' ? unknown : 0),
  };
}

/** What the learner's memory calls a load. */
export const loadName = ({ display: { left, right, hidden, mark } }: BalanceScaleProblem): string =>
  `${left.join('+')}|${right.join('+')}|${hidden.side}${hidden.count}${mark ?? ''}`;

export function generateBalanceScale(
  level: number,
  rng: RngFunction = Math.random,
  { rested = nothingMet() }: GeneratorContext = {},
): BalanceScaleProblem {
  return leastMet(
    () => dealLoad(level, rng),
    (one) => [loadName(one)],
    rested,
  );
}

function dealLoad(level: number, rng: RngFunction): BalanceScaleProblem {
  const progression = getBalanceEquationProgression(
    getPackItems<BalanceEquationProgressionItem>(MATH_BALANCE_EQUATIONS_PACK.id),
    level,
  );
  const { minSum, maxSum, minVisibleWeight, hiddenWeights: count } = progression;
  let known: number[] = [];
  let answer: number;
  let total: number;
  if (progression.answers) {
    answer = getRandom([...progression.answers], rng)!;
    if (progression.knownBeside) known = [randomInt(minVisibleWeight, 9, rng)];
    total = count * answer + (known[0] ?? 0);
  } else {
    // Two equal unknowns need an even total, each even total as likely.
    total =
      count === 2
        ? 2 * randomInt(Math.ceil(minSum / 2), Math.floor(maxSum / 2), rng)
        : randomInt(minSum, maxSum, rng);
    answer = total / count;
  }

  const product = progression.product ? productBelow(total - minVisibleWeight, rng) : null;
  const full = product
    ? [product.weight, total - product.weight]
    : splitWeights(rng, total, progression.fullPanWeights, minVisibleWeight);
  // One unknown stands beside a known weight.
  if (count === 1) {
    // The pan has room for what is left.
    const least = Math.max(minVisibleWeight, total - MOST_TO_BUILD);
    let weight = randomInt(least, total - minVisibleWeight, rng);
    if (weight === full[0] && level > 2) weight = randomInt(least, total - minVisibleWeight, rng);
    known = [weight];
    answer = total - weight;
  }
  const side = progression.hiddenSide === 'either' && rng() < 0.5 ? 'left' : 'right';

  return {
    type: 'balance_scale',
    display: {
      left: side === 'left' ? known : full,
      right: side === 'left' ? full : known,
      hidden: { side, count },
      ...(product && { mark: product.mark }),
    },
    answer,
    weights: [...progression.weights],
    uid: uid(rng),
  };
}

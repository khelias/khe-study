import type { ContentPack } from '../../types';
import { MATH_BALANCE_EQUATIONS_SKILL } from '../../skills/math';

/**
 * The pan the unknown weight sits on: always the right one, or either. From the
 * second rule on, the unknown may be found on the left as well.
 */
export type BalanceEquationHiddenSide = 'right' | 'either';

export interface BalanceEquationProgressionItem {
  minLevel: number;
  maxLevel?: number;
  minSum: number;
  maxSum: number;
  minVisibleWeight: number;
  /** The weights the child builds the unknown from, as many of each as needed. */
  weights: readonly number[];
  hiddenSide: BalanceEquationHiddenSide;
  /** Weights on the pan with no unknown. */
  fullPanWeights: 2 | 3;
  /** Unknown weights, all equal: one beside a known weight, or more alone (? + ? = 8). */
  hiddenWeights: 1 | 2 | 3;
  /** Two or more unknowns have a known weight beside them too (? + ? + 3 = 15). */
  knownBeside?: boolean;
  /** What an unknown may weigh, where the pan has room for fewer weights. */
  answers?: readonly number[];
  /** One weight of the full pan is marked with a product: 3 × 4. */
  product?: boolean;
}

// Within ten, within twenty with three weights from 7, two equal unknowns from 9, three from 13 and a
// known weight beside two from 15, and weights marked with a product from 17.
const ITEMS: readonly BalanceEquationProgressionItem[] = [
  {
    minLevel: 1,
    maxLevel: 2,
    minSum: 4,
    maxSum: 7,
    minVisibleWeight: 2,
    weights: [1, 2, 5],
    hiddenSide: 'right',
    fullPanWeights: 2,
    hiddenWeights: 1,
  },
  {
    minLevel: 3,
    maxLevel: 4,
    minSum: 6,
    maxSum: 10,
    minVisibleWeight: 2,
    weights: [1, 2, 5],
    hiddenSide: 'right',
    fullPanWeights: 2,
    hiddenWeights: 1,
  },
  {
    minLevel: 5,
    maxLevel: 5,
    minSum: 11,
    maxSum: 16,
    minVisibleWeight: 2,
    weights: [1, 2, 5, 10],
    hiddenSide: 'right',
    fullPanWeights: 2,
    hiddenWeights: 1,
  },
  {
    minLevel: 6,
    maxLevel: 6,
    minSum: 11,
    maxSum: 18,
    minVisibleWeight: 2,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 2,
    hiddenWeights: 1,
  },
  {
    minLevel: 7,
    maxLevel: 8,
    minSum: 12,
    maxSum: 20,
    minVisibleWeight: 2,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 1,
  },
  {
    minLevel: 9,
    maxLevel: 10,
    minSum: 12,
    maxSum: 20,
    minVisibleWeight: 2,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 2,
  },
  {
    minLevel: 11,
    maxLevel: 12,
    minSum: 20,
    maxSum: 40,
    minVisibleWeight: 3,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 2,
    // Three weights at most make each of these.
    answers: [10, 11, 12, 13, 14, 15, 16, 17, 20],
  },
  {
    minLevel: 13,
    maxLevel: 14,
    minSum: 21,
    maxSum: 45,
    minVisibleWeight: 4,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 3,
    // Two weights at most make each of these.
    answers: [7, 10, 11, 12, 15],
  },
  {
    minLevel: 15,
    maxLevel: 16,
    minSum: 24,
    maxSum: 49,
    minVisibleWeight: 4,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 2,
    knownBeside: true,
    answers: [10, 11, 12, 15, 20],
  },
  {
    minLevel: 17,
    maxLevel: 18,
    minSum: 24,
    maxSum: 60,
    minVisibleWeight: 4,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 2,
    hiddenWeights: 1,
    product: true,
  },
  {
    minLevel: 19,
    minSum: 24,
    maxSum: 60,
    minVisibleWeight: 4,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 2,
    hiddenWeights: 2,
    knownBeside: true,
    product: true,
    answers: [10, 11, 12, 15, 20, 25],
  },
];

export function getBalanceEquationProgression(
  items: readonly BalanceEquationProgressionItem[],
  level = 1,
): BalanceEquationProgressionItem {
  const progression = items.find(
    (item) => level >= item.minLevel && (item.maxLevel === undefined || level <= item.maxLevel),
  );
  if (!progression) {
    throw new Error(`No balance equation progression found for level ${level}`);
  }
  return progression;
}

export const MATH_BALANCE_EQUATIONS_PACK: ContentPack<BalanceEquationProgressionItem> = {
  id: 'math.balance_equations.core',
  skillId: MATH_BALANCE_EQUATIONS_SKILL.id,
  locale: 'et',
  version: '2.0.0',
  title: {
    et: 'Tasakaaluvõrrandite astmestik',
    en: 'Balance equation progression',
  },
  items: ITEMS,
};

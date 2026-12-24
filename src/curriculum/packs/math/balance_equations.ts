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
}

// A new rule every few levels (growth table): the 10 weight from 5, the unknown on either pan from 6,
// three weights on the full pan from 8, two equal unknowns from 12, three from 17, and a known weight
// beside two unknowns from 19.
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
    minSum: 9,
    maxSum: 14,
    minVisibleWeight: 2,
    weights: [1, 2, 5, 10],
    hiddenSide: 'right',
    fullPanWeights: 2,
    hiddenWeights: 1,
  },
  {
    minLevel: 6,
    maxLevel: 6,
    minSum: 9,
    maxSum: 14,
    minVisibleWeight: 2,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 2,
    hiddenWeights: 1,
  },
  {
    minLevel: 7,
    maxLevel: 7,
    minSum: 12,
    maxSum: 18,
    minVisibleWeight: 3,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 2,
    hiddenWeights: 1,
  },
  {
    minLevel: 8,
    maxLevel: 9,
    minSum: 12,
    maxSum: 18,
    minVisibleWeight: 3,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 1,
  },
  {
    minLevel: 10,
    maxLevel: 11,
    minSum: 16,
    maxSum: 24,
    minVisibleWeight: 3,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 1,
  },
  {
    minLevel: 12,
    maxLevel: 14,
    minSum: 16,
    maxSum: 24,
    minVisibleWeight: 3,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 2,
  },
  {
    minLevel: 15,
    maxLevel: 16,
    minSum: 21,
    maxSum: 32,
    minVisibleWeight: 4,
    weights: [1, 2, 5, 10],
    hiddenSide: 'either',
    fullPanWeights: 3,
    hiddenWeights: 2,
  },
  {
    minLevel: 17,
    maxLevel: 18,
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
    minLevel: 19,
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
  version: '1.3.0',
  title: {
    et: 'Tasakaaluvõrrandite astmestik',
    en: 'Balance equation progression',
  },
  items: ITEMS,
};

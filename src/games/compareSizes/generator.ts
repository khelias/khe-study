import { getPackItems } from '../../curriculum';
import {
  MATH_COMPARE_NUMBERS_PACK,
  getCompareNumberStage,
  type CompareNumberStageItem,
} from '../../curriculum/packs/math/compare_numbers';
import { dealPairs } from '../../engine/magpieRace';
import { uid } from '../../engine/rng';
import type { CompareSizesProblem, GeneratorContext, RngFunction } from '../../types/game';

export function generateCompareSizes(
  level: number,
  rng: RngFunction = Math.random,
  { rested }: GeneratorContext = {},
): CompareSizesProblem {
  const stage = getCompareNumberStage(
    getPackItems<CompareNumberStageItem>(MATH_COMPARE_NUMBERS_PACK.id),
    level,
  );
  return {
    type: 'compare_sizes',
    pairs: dealPairs(level, stage, rng, rested),
    canBeEqual: stage.symbolOptions.includes('equal'),
    uid: uid(rng),
  };
}

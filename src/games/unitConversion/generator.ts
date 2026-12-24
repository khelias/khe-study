import { getPackItems } from '../../curriculum';
import {
  getUnitConversionStage,
  MATH_UNIT_CONVERSIONS_PACK,
  unitsOf,
  type UnitConversionItem,
} from '../../curriculum/packs/math/unit_conversions';
import { dealBridges } from '../../engine/bridge';
import { uid } from '../../engine/rng';
import type { GeneratorContext, RngFunction, UnitConversionProblem } from '../../types/game';

export function generateUnitConversion(
  level: number,
  rng: RngFunction = Math.random,
  { rested }: GeneratorContext = {},
): UnitConversionProblem {
  const items = getPackItems<UnitConversionItem>(MATH_UNIT_CONVERSIONS_PACK.id);
  const units = unitsOf(items, getUnitConversionStage(items, level));
  return { type: 'unit_conversion', tasks: dealBridges(level, units, rng, rested), uid: uid(rng) };
}

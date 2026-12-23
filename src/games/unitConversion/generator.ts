import { getPackItems } from '../../curriculum';
import {
  getUnitConversionStage,
  MATH_UNIT_CONVERSIONS_PACK,
  unitsOf,
  type UnitConversionItem,
} from '../../curriculum/packs/math/unit_conversions';
import { dealBridges } from '../../engine/bridge';
import { uid } from '../../engine/rng';
import type { RngFunction, UnitConversionProblem } from '../../types/game';

export function generateUnitConversion(
  level: number,
  rng: RngFunction = Math.random,
): UnitConversionProblem {
  const items = getPackItems<UnitConversionItem>(MATH_UNIT_CONVERSIONS_PACK.id);
  const units = unitsOf(items, getUnitConversionStage(items, level));
  return { type: 'unit_conversion', tasks: dealBridges(level, units, rng), uid: uid(rng) };
}

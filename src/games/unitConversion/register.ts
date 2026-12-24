/**
 * unit_conversion mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: a bridge built to the exact length, and one that holds only so much.
 */

import { MATH_UNIT_CONVERSIONS_PACK } from '../../curriculum/packs/math/unit_conversions';
import { MATH_UNIT_CONVERSIONS_SKILL } from '../../curriculum/skills/math';
import { bridgeName, GAPS, LOADS } from '../../engine/bridge';
import { gameRegistry } from '../registry';
import { UNIT_CONVERSION_CONFIG } from './config';
import { generateUnitConversion } from './generator';
import { validateUnitConversion } from './validator';
import { UnitConversionView } from './View';
import type { UnitConversionProblem } from '../../types/game';

gameRegistry.register<UnitConversionProblem>({
  id: 'unit_conversion',
  round: { kind: 'tasks', size: GAPS + LOADS },
  // All the bridges lie in one problem.
  nextProblem: () => null,
  component: UnitConversionView,
  generator: generateUnitConversion,
  config: UNIT_CONVERSION_CONFIG,
  validator: validateUnitConversion,
  skillIds: [MATH_UNIT_CONVERSIONS_SKILL.id],
  contentPackId: MATH_UNIT_CONVERSIONS_PACK.id,
  itemsOf: ({ tasks }) => tasks.map(bridgeName),
});

/**
 * compare_sizes mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: grab the bigger of two heaps of nuts before a magpie flies off with it.
 */

import { MATH_COMPARE_NUMBERS_PACK } from '../../curriculum/packs/math/compare_numbers';
import { MATH_COMPARE_NUMBERS_SKILL } from '../../curriculum/skills/math';
import { gameRegistry } from '../registry';
import { COMPARE_SIZES_CONFIG } from './config';
import { generateCompareSizes } from './generator';
import { validateCompareSizes } from './validator';
import { CompareSizesView } from './View';
import { pairName, PAIRS } from '../../engine/magpieRace';
import type { CompareSizesProblem } from '../../types/game';

gameRegistry.register<CompareSizesProblem>({
  id: 'compare_sizes',
  round: { kind: 'tasks', size: PAIRS },
  // The round's heaps lie in one problem.
  nextProblem: () => null,
  component: CompareSizesView,
  generator: generateCompareSizes,
  config: COMPARE_SIZES_CONFIG,
  validator: validateCompareSizes,
  skillIds: [MATH_COMPARE_NUMBERS_SKILL.id],
  contentPackId: MATH_COMPARE_NUMBERS_PACK.id,
  // The spare pairs may never be shown.
  itemsOf: ({ pairs }) => pairs.slice(0, PAIRS).map(pairName),
});

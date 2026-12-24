/**
 * shape_shift mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: painted blocks laid into a shadow, as a mirror image or after a model.
 * Content: GEOMETRY_FIGURES_PACK.
 */

import { MATH_GEOMETRY_SHAPES_SPATIAL_SKILL } from '../../curriculum/skills/math';
import { GEOMETRY_FIGURES_PACK } from '../../curriculum/packs/geometry/figures';
import { BLOCK_TASKS } from '../../engine/blockTasks';
import { gameRegistry } from '../registry';
import { SHAPE_SHIFT_CONFIG } from './config';
import { generateShapeShift } from './generator';
import { validateShapeShift } from './validator';
import { ShapeShiftView } from './View';
import type { ShapeShiftProblem } from '../../types/game';

gameRegistry.register<ShapeShiftProblem>({
  id: 'shape_shift',
  // Nothing here can be done wrong for good, so no life is ever lost.
  round: { kind: 'tasks', size: BLOCK_TASKS, safe: true },
  // All the figures lie in one problem.
  nextProblem: () => null,
  component: ShapeShiftView,
  generator: generateShapeShift,
  config: SHAPE_SHIFT_CONFIG,
  validator: validateShapeShift,
  skillIds: [MATH_GEOMETRY_SHAPES_SPATIAL_SKILL.id],
  contentPackId: GEOMETRY_FIGURES_PACK.id,
  contentItemIds: (p) => p.tasks.map(({ figure }) => figure),
});

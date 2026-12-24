/**
 * shape_shift mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: drag/rotate geometric pieces onto the board to match a target.
 * Content: SHAPE_SHIFT_PUZZLES_PACK.
 */

import { MATH_GEOMETRY_SHAPES_SPATIAL_SKILL } from '../../curriculum/skills/math';
import { SHAPE_SHIFT_PUZZLES_PACK } from '../../curriculum/packs/geometry/shapeShiftPuzzles';
import { gameRegistry } from '../registry';
import { SHAPE_SHIFT_CONFIG } from './config';
import { generateShapeShift } from './generator';
import { validateShapeShift } from './validator';
import { ShapeShiftView } from './View';
import type { ShapeShiftProblem } from '../../types/game';

gameRegistry.register<ShapeShiftProblem>({
  id: 'shape_shift',
  round: { kind: 'puzzle', size: 2, safe: true },
  component: ShapeShiftView,
  generator: generateShapeShift,
  config: SHAPE_SHIFT_CONFIG,
  validator: validateShapeShift,
  skillIds: [MATH_GEOMETRY_SHAPES_SPATIAL_SKILL.id],
  contentPackId: SHAPE_SHIFT_PUZZLES_PACK.id,
  problemKey: (p) => `shapeshift:${p.puzzle.id}`,
  contentItemIds: (p) => [p.puzzle.id],
  renderKey: (p) => `${p.uid}:${p.puzzle.id}`,
});

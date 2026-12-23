/**
 * shape_dash mechanic registration. See src/games/balanceScale/register.ts for
 * the established colocation pattern (ADR-0001).
 *
 * Mechanic: a squirrel runs along a boardwalk and stops at five gates, each a question about shapes.
 * Content: MATH_GEOMETRY_SHAPES_PACK.
 */

import { MATH_GEOMETRY_SHAPES_VERBAL_SKILL } from '../../curriculum/skills/math';
import { MATH_GEOMETRY_SHAPES_PACK } from '../../curriculum/packs/math/geometry_shapes';
import { gameRegistry } from '../registry';
import { SHAPE_DASH_CONFIG } from './config';
import { GATES, generateShapeDash } from './generator';
import { validateShapeDash } from './validator';
import { ShapeDashView } from './View';
import type { ShapeDashProblem } from '../../types/game';

gameRegistry.register<ShapeDashProblem>({
  id: 'shape_dash',
  round: { kind: 'run', size: GATES },
  // The round's five gates lie in one run.
  nextProblem: () => null,
  component: ShapeDashView,
  generator: generateShapeDash,
  config: SHAPE_DASH_CONFIG,
  validator: validateShapeDash,
  skillIds: [MATH_GEOMETRY_SHAPES_VERBAL_SKILL.id],
  contentPackId: MATH_GEOMETRY_SHAPES_PACK.id,
  contentItemIds: (p) => p.gates.map((gate) => gate.contentItemId),
});

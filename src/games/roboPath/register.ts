/**
 * robo_path mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: cards that a robot does one after another on a board of slabs.
 */

import { MATH_GRID_NAVIGATION_SKILL } from '../../curriculum/skills/math';
import { MATH_GRID_NAVIGATION_PACK } from '../../curriculum/packs/math/grid_navigation';
import { ROBO_TASKS } from '../../engine/roboTasks';
import { gameRegistry } from '../registry';
import { ROBO_PATH_CONFIG } from './config';
import { generateRoboPath } from './generator';
import { validateRoboPath } from './validator';
import { RoboPathView } from './View';
import type { RoboPathProblem } from '../../types/game';

gameRegistry.register<RoboPathProblem>({
  id: 'robo_path',
  round: { kind: 'tasks', size: ROBO_TASKS },
  // All the boards lie in one problem.
  nextProblem: () => null,
  component: RoboPathView,
  generator: generateRoboPath,
  config: ROBO_PATH_CONFIG,
  validator: validateRoboPath,
  skillIds: [MATH_GRID_NAVIGATION_SKILL.id],
  contentPackId: MATH_GRID_NAVIGATION_PACK.id,
});

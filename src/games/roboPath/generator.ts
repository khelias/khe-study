import { getPackItems } from '../../curriculum';
import {
  MATH_GRID_NAVIGATION_PACK,
  roboRoundAt,
  type RoboRoundItem,
} from '../../curriculum/packs/math/grid_navigation';
import { dealRoboTasks } from '../../engine/roboTasks';
import { uid } from '../../engine/rng';
import type { RngFunction, RoboPathProblem } from '../../types/game';

/** A round of Roborada: five boards for the level. */
export function generateRoboPath(level: number, rng: RngFunction = Math.random): RoboPathProblem {
  const round = roboRoundAt(getPackItems<RoboRoundItem>(MATH_GRID_NAVIGATION_PACK.id), level);
  return { type: 'robo_path', uid: uid(rng), tasks: dealRoboTasks(round, rng) };
}

import { getPackItems } from '../../curriculum';
import {
  blockRoundAt,
  GEOMETRY_FIGURES_PACK,
  type GradedFigure,
} from '../../curriculum/packs/geometry/figures';
import { dealBlocks } from '../../engine/blockTasks';
import { nothingMet } from '../../engine/rested';
import { uid } from '../../engine/rng';
import type { GeneratorContext, RngFunction, ShapeShiftProblem } from '../../types/game';

/** A round of Klotsipildid: four figures for the level. */
export function generateShapeShift(
  level: number,
  rng: RngFunction = Math.random,
  { rested = nothingMet() }: GeneratorContext = {},
): ShapeShiftProblem {
  const figures = getPackItems<GradedFigure>(GEOMETRY_FIGURES_PACK.id);
  return {
    type: 'shape_shift',
    uid: uid(rng),
    tasks: dealBlocks(blockRoundAt(level), figures, rested, rng),
  };
}

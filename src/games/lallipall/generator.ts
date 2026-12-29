import { uid } from '../../engine/rng';
import type { GeneratorFunction, LallipallProblem } from '../../types/game';

/** The tracks are on the learner's own map, so a round has nothing to deal. */
export const generateLallipall: GeneratorFunction = (
  _level,
  rng = Math.random,
): LallipallProblem => ({ type: 'lallipall', uid: uid(rng) });

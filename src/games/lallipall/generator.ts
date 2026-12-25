import { nothingMet } from '../../engine/rested';
import { uid } from '../../engine/rng';
import type { GeneratorFunction, LallipallProblem } from '../../types/game';
import { dealTracks } from './tracks';

/** A round of Lallipall: a track in each of the three places. */
export const generateLallipall: GeneratorFunction = (
  level,
  rng = Math.random,
  context,
): LallipallProblem => ({
  type: 'lallipall',
  uid: uid(rng),
  tracks: dealTracks(level, context?.rested ?? nothingMet(), rng),
});

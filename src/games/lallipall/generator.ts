import { EMPTY_BALL, specialFor } from '../../engine/lallipall';
import { nothingMet } from '../../engine/rested';
import { uid } from '../../engine/rng';
import type { GeneratorFunction, LallipallProblem } from '../../types/game';
import { dealTracks } from './tracks';

/** A round of Lallipall: a track in each of the three places, or the third one brings a friend. */
export const generateLallipall: GeneratorFunction = (
  level,
  rng = Math.random,
  context,
): LallipallProblem => {
  const tracks = dealTracks(level, context?.rested ?? nothingMet(), rng);
  const special = specialFor(context?.ball ?? EMPTY_BALL);
  return {
    type: 'lallipall',
    uid: uid(rng),
    tracks: special ? [...tracks.slice(0, -1), special] : tracks,
  };
};

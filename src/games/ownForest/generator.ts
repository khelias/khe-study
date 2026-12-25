import { uid } from '../../engine/rng';
import type { OwnForestProblem, RngFunction } from '../../types/game';

/** What is asked depends on the forest and the hour, so the view deals it as the round goes on. */
export const generateOwnForest = (
  level: number,
  rng: RngFunction = Math.random,
): OwnForestProblem => ({
  type: 'own_forest',
  level,
  seed: Math.floor(rng() * 2 ** 31),
  uid: uid(rng),
});

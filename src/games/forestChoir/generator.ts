import { askedIn, dealChoir } from '../../engine/forestChoir';
import { leastMet, nothingMet } from '../../engine/rested';
import { uid } from '../../engine/rng';
import type { ForestChoirProblem, GeneratorContext, RngFunction } from '../../types/game';
import { forestIn, MONTHS } from './cast';

export function generateForestChoir(
  level: number,
  rng: RngFunction = Math.random,
  { rested = nothingMet() }: GeneratorContext = {},
): ForestChoirProblem {
  // Of the months it takes the one that brings those met least.
  const tasks = leastMet(
    () => {
      const month = MONTHS[Math.floor(rng() * MONTHS.length)]!;
      return dealChoir(level, forestIn(month), rested, rng);
    },
    askedIn,
    rested,
  );
  return { type: 'forest_choir', tasks, uid: uid(rng) };
}

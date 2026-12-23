import { getPackItems } from '../../curriculum';
import {
  cyclesFor,
  MATH_PATTERN_SEQUENCES_PACK,
  type PatternSequenceItem,
} from '../../curriculum/packs/math/pattern_sequences';
import { uid } from '../../engine/rng';
import { dealSongs } from '../../engine/songTrain';
import type { PatternProblem, RngFunction } from '../../types/game';

export function generatePattern(level: number, rng: RngFunction = Math.random): PatternProblem {
  const items = getPackItems<PatternSequenceItem>(MATH_PATTERN_SEQUENCES_PACK.id);
  const every = items.map(({ cycle }) => cycle);
  return {
    type: 'pattern',
    tasks: dealSongs(level, cyclesFor(items, level), every, rng),
    uid: uid(rng),
  };
}

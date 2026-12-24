import { getPackItems } from '../../curriculum';
import {
  itemsOf,
  LANGUAGE_SPATIAL_SENTENCES_PACK,
  type SpatialSentenceItem,
} from '../../curriculum/packs/language/spatialSentences';
import { dealHideAndSeek } from '../../engine/hideAndSeek';
import { shuffle, uid } from '../../engine/rng';
import type { GeneratorContext, RngFunction, SentenceLogicProblem } from '../../types/game';

export function generateSentenceLogic(
  level: number,
  rng: RngFunction = Math.random,
  { rested }: GeneratorContext = {},
): SentenceLogicProblem {
  const game = dealHideAndSeek(level, rng, rested);
  const words = getPackItems<SpatialSentenceItem>(LANGUAGE_SPATIAL_SENTENCES_PACK.id);
  const animals = itemsOf(words, 'animal').map(({ id }) => id);
  return {
    type: 'sentence_logic',
    ...game,
    animals: shuffle(animals, rng).slice(0, game.seek.heaps.length),
    uid: uid(rng),
  };
}

import { getPackItems } from '../../curriculum';
import {
  itemsOf,
  LANGUAGE_SPATIAL_SENTENCES_PACK,
  type SpatialSentenceItem,
} from '../../curriculum/packs/language/spatialSentences';
import { dealHideAndSeek } from '../../engine/hideAndSeek';
import { shuffle, uid } from '../../engine/rng';
import { STAGE, type SchoolStage } from '../../learner/schoolStage';
import type { GeneratorContext, RngFunction, SentenceLogicProblem } from '../../types/game';

/** From these levels the sentence stands by the picture, and then without it. */
const SENTENCE_FROM = 3;
const WORDS_FROM = 5;

/** How places are told at a level; a child who does not read yet always has the picture. */
const tellsAt = (level: number, stage?: SchoolStage): SentenceLogicProblem['tells'] => {
  if (level < SENTENCE_FROM) return 'picture';
  return level < WORDS_FROM || stage === STAGE.kindergarten ? 'both' : 'words';
};

export function generateSentenceLogic(
  level: number,
  rng: RngFunction = Math.random,
  { rested, stage }: GeneratorContext = {},
): SentenceLogicProblem {
  const game = dealHideAndSeek(level, rng, rested);
  const words = getPackItems<SpatialSentenceItem>(LANGUAGE_SPATIAL_SENTENCES_PACK.id);
  const animals = itemsOf(words, 'animal').map(({ id }) => id);
  return {
    type: 'sentence_logic',
    ...game,
    animals: shuffle(animals, rng).slice(0, game.seek.heaps.length),
    tells: tellsAt(level, stage),
    uid: uid(rng),
  };
}

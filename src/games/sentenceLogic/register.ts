/**
 * sentence_logic mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: hide and seek by sentences that say where someone is.
 */

import { LANGUAGE_SPATIAL_SENTENCES_PACK } from '../../curriculum/packs/language/spatialSentences';
import { LANGUAGE_SPATIAL_SENTENCES_SKILL } from '../../curriculum/skills/language';
import { cluesIn, FINDS, HIDES } from '../../engine/hideAndSeek';
import type { SentenceLogicProblem } from '../../types/game';
import { gameRegistry } from '../registry';
import { SENTENCE_LOGIC_CONFIG } from './config';
import { generateSentenceLogic } from './generator';
import { validateSentenceLogic } from './validator';
import { SentenceLogicView } from './View';

gameRegistry.register<SentenceLogicProblem>({
  id: 'sentence_logic',
  round: { kind: 'tasks', size: FINDS + HIDES },
  // The round's clues and heaps lie in one problem.
  nextProblem: () => null,
  component: SentenceLogicView,
  generator: generateSentenceLogic,
  config: SENTENCE_LOGIC_CONFIG,
  validator: validateSentenceLogic,
  skillIds: [LANGUAGE_SPATIAL_SENTENCES_SKILL.id],
  contentPackId: LANGUAGE_SPATIAL_SENTENCES_PACK.id,
  itemsOf: ({ seek }) => cluesIn(seek),
});

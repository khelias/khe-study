/**
 * letter_match mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: lay the small letter of a capital, or what a stretch of the alphabet
 * misses. The view lays letters on the shared OakStage.
 */

import { LANGUAGE_VOCABULARY_SKILL } from '../../curriculum/skills/language';
import { gameRegistry } from '../registry';
import { LETTER_MATCH_CONFIG } from './config';
import { generateLetterMatch, stretchName } from './generator';
import { validateLetterMatch } from './validator';
import { LetterMatchView } from './View';
import type { LetterMatchProblem } from '../../types/game';

gameRegistry.register<LetterMatchProblem>({
  id: 'letter_match',
  round: { kind: 'tasks', size: 8 },
  component: LetterMatchView,
  generator: generateLetterMatch,
  config: LETTER_MATCH_CONFIG,
  validator: validateLetterMatch,
  skillIds: [LANGUAGE_VOCABULARY_SKILL.id],
  renderKey: () => 'oak',
  itemsOf: ({ display, parts, given }) => [display ?? stretchName(parts, given)],
});

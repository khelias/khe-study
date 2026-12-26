/**
 * pattern mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: a train whose singers follow a pattern, so that a wrong one is heard as well as seen.
 */

import { MATH_PATTERN_SEQUENCES_PACK } from '../../curriculum/packs/math/pattern_sequences';
import { MATH_PATTERN_SEQUENCES_SKILL } from '../../curriculum/skills/math';
import { FILLS, SWAPS } from '../../engine/songTrain';
import { gameRegistry } from '../registry';
import { PATTERN_CONFIG } from './config';
import { generatePattern } from './generator';
import { validatePattern } from './validator';
import { PatternView } from './View';
import type { PatternProblem } from '../../types/game';

gameRegistry.register<PatternProblem>({
  id: 'pattern',
  round: { kind: 'tasks', size: FILLS + SWAPS },
  record: 'echo',
  // All the trains lie in one problem.
  nextProblem: () => null,
  component: PatternView,
  generator: generatePattern,
  config: PATTERN_CONFIG,
  validator: validatePattern,
  skillIds: [MATH_PATTERN_SEQUENCES_SKILL.id],
  contentPackId: MATH_PATTERN_SEQUENCES_PACK.id,
});

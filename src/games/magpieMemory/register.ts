/**
 * memory_math and picture_pairs registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: pairs under heaps of leaves, found before a magpie finds them.
 */

import { MATH_ADDITION_MEMORY_PACK } from '../../curriculum/packs/math/addition_memory';
import { LANGUAGE_VOCABULARY_SKILL } from '../../curriculum/skills/language';
import { MATH_ADDITION_MEMORY_SKILL } from '../../curriculum/skills/math';
import { pairsIn } from '../../engine/magpieMemory';
import type { HiddenPairsProblem, MemoryMathProblem, PicturePairsProblem } from '../../types/game';
import { gameRegistry, type GameRegistryEntry } from '../registry';
import { MEMORY_MATH_CONFIG, PICTURE_PAIRS_CONFIG } from './config';
import { generateMemoryMath, generatePicturePairs } from './generator';
import { validateHiddenPairs } from './validator';
import { MagpieMemoryView } from './View';

const duel = {
  round: { kind: 'board', size: 1 },
  // A lost board costs a life, and the next one lies in the same problem.
  nextProblem: () => null,
  component: MagpieMemoryView,
  validator: validateHiddenPairs,
} satisfies Partial<GameRegistryEntry>;
const itemsOf = ({ boards }: HiddenPairsProblem) => pairsIn(boards[0] ?? []);

gameRegistry.register<MemoryMathProblem>({
  ...duel,
  itemsOf,
  id: 'memory_math',
  generator: generateMemoryMath,
  config: MEMORY_MATH_CONFIG,
  skillIds: [MATH_ADDITION_MEMORY_SKILL.id],
  contentPackId: MATH_ADDITION_MEMORY_PACK.id,
});

gameRegistry.register<PicturePairsProblem>({
  ...duel,
  itemsOf,
  id: 'picture_pairs',
  generator: generatePicturePairs,
  config: PICTURE_PAIRS_CONFIG,
  skillIds: [LANGUAGE_VOCABULARY_SKILL.id],
});

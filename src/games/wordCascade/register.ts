/**
 * word_cascade mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * One mechanic (WordCascadeView), two bindings: the core short-word pack and a
 * long-word pack. Both share the validator + view; only generator + skill differ.
 */

import {
  LANGUAGE_LONG_VOCABULARY_SKILL,
  LANGUAGE_VOCABULARY_SKILL,
} from '../../curriculum/skills/language';
import { FALL_WORDS } from '../../engine/leafFall';
import { gameRegistry, type GameRegistryEntry } from '../registry';
import { WORD_CASCADE_CONFIG, WORD_CASCADE_LONG_CONFIG } from './config';
import { generateWordCascade, generateWordCascadeLong } from './generator';
import { validateWordCascade } from './validator';
import { WordCascadeView } from './View';
import type { WordCascadeProblem } from '../../types/game';

const wordCascadeHooks = {
  round: { kind: 'tasks', size: FALL_WORDS },
  // All the words lie in one problem.
  nextProblem: () => null,
  itemsOf: ({ words }: WordCascadeProblem) => words.map(({ word }) => word),
  endless: (held: WordCascadeProblem | null, dealt: WordCascadeProblem) => ({
    ...(held ?? dealt),
    endless: true,
    words: [...(held?.words ?? []), { ...dealt.words[0]!, level: dealt.level }],
  }),
} satisfies Partial<GameRegistryEntry<WordCascadeProblem>>;

gameRegistry.register({
  id: 'word_cascade',
  component: WordCascadeView,
  generator: generateWordCascade,
  config: WORD_CASCADE_CONFIG,
  validator: validateWordCascade,
  skillIds: [LANGUAGE_VOCABULARY_SKILL.id],
  ...wordCascadeHooks,
});

// Long-word pack binding (same mechanic/view as Sõnakosk).
gameRegistry.register({
  id: 'word_cascade_long',
  component: WordCascadeView,
  generator: generateWordCascadeLong,
  config: WORD_CASCADE_LONG_CONFIG,
  validator: validateWordCascade,
  skillIds: [LANGUAGE_LONG_VOCABULARY_SKILL.id],
  ...wordCascadeHooks,
});

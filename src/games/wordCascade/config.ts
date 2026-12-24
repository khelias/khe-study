import type { GameConfig } from '../../types/game';

export const WORD_CASCADE_CONFIG: GameConfig = {
  needsReading: true,
  id: 'word_cascade',
  title: 'WORD CASCADE: CORE',
  desc: 'Short and familiar words',
  difficulty: 'medium',
  category: 'language',
  mechanic: 'word_cascade',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  promptLow: 'two-rows',
  showsFirstMove: true,
  arrivalMs: 1800,
  paidHints: [{ id: 'reveal_next', cost: 1, labelKey: 'games.word_cascade.hintRevealNextCost' }],
};

export const WORD_CASCADE_LONG_CONFIG: GameConfig = {
  needsReading: true,
  id: 'word_cascade_long',
  title: 'WORD CASCADE: LONG',
  desc: 'Longer word challenge',
  difficulty: 'hard',
  category: 'language',
  mechanic: 'word_cascade',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  promptLow: 'two-rows',
  showsFirstMove: true,
  arrivalMs: 1800,
  paidHints: [{ id: 'reveal_next', cost: 1, labelKey: 'games.word_cascade.hintRevealNextCost' }],
};

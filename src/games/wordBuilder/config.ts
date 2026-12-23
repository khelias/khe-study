import type { GameConfig } from '../../types/game';

export const WORD_BUILDER_CONFIG: GameConfig = {
  needsReading: true,
  id: 'word_builder',
  title: 'WORD MASTER',
  desc: 'Build a word from letters',
  difficulty: 'easy',
  category: 'language',
  stage: 'immersive',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  paidHints: [
    { id: 'reveal_next', cost: 1, labelKey: 'games.word_builder.hintRevealNextCost' },
    { id: 'eliminate', cost: 1, labelKey: 'games.word_builder.hintEliminateCost' },
  ],
};

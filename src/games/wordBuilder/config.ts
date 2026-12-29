import { OAK_LOST_MS } from '../../engine/laying';
import type { GameConfig } from '../../types/game';

export const WORD_BUILDER_CONFIG: GameConfig = {
  needsReading: true,
  id: 'word_builder',
  remembers: 600,
  title: 'WORD MASTER',
  desc: 'Build a word from letters',
  difficulty: 'easy',
  category: 'language',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  lostMs: OAK_LOST_MS,
  paidHints: [
    { id: 'reveal_next', cost: 1, labelKey: 'games.word_builder.hintRevealNextCost' },
    { id: 'eliminate', cost: 1, labelKey: 'games.word_builder.hintEliminateCost' },
  ],
};

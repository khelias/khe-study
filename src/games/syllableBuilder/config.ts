import { OAK_LOST_MS } from '../../engine/laying';
import type { GameConfig } from '../../types/game';

export const SYLLABLE_BUILDER_CONFIG: GameConfig = {
  needsReading: true,
  id: 'syllable_builder',
  remembers: 600,
  title: 'SYLLABLE MASTER',
  desc: 'Put syllables together into a word',
  difficulty: 'easy',
  category: 'language',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  lostMs: OAK_LOST_MS,
  paidHints: [
    { id: 'reveal_next', cost: 1, labelKey: 'games.syllable_builder.hintRevealNextCost' },
    { id: 'eliminate', cost: 1, labelKey: 'games.syllable_builder.hintEliminateCost' },
  ],
};

import { OAK_LOST_MS } from '../../engine/laying';
import type { GameConfig } from '../../types/game';

export const LETTER_MATCH_CONFIG: GameConfig = {
  id: 'letter_match',
  title: 'LETTER DETECTIVE',
  desc: 'Find the correct letter',
  difficulty: 'easy',
  category: 'language',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  lostMs: OAK_LOST_MS,
  paidHints: [{ id: 'eliminate', cost: 1, labelKey: 'games.letter_match.hintEliminateCost' }],
};

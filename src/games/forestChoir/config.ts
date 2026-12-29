import type { GameConfig } from '../../types/game';

export const FOREST_CHOIR_CONFIG: GameConfig = {
  id: 'forest_choir',
  title: 'NIGHT CHOIR',
  desc: 'Find by the voice who calls in the dark',
  difficulty: 'easy',
  category: 'nature',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  paidHints: [{ id: 'show_one', cost: 1, labelKey: 'games.forest_choir.hintWho' }],
};

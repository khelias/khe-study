import type { GameConfig } from '../../types/game';

export const OWN_FOREST_CONFIG: GameConfig = {
  id: 'own_forest',
  title: 'MY FOREST',
  desc: 'Make a place where animals want to live',
  difficulty: 'easy',
  category: 'nature',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  // Whoever moved in last is seen going home.
  arrivalMs: 4200,
  paidHints: [{ id: 'eliminate', cost: 1, labelKey: 'games.own_forest.hintEliminateCost' }],
};

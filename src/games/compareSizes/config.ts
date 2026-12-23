import type { GameConfig } from '../../types/game';

export const COMPARE_SIZES_CONFIG: GameConfig = {
  id: 'compare_sizes',
  title: 'FASTER THAN THE MAGPIE',
  desc: 'Take the bigger heap before the magpie',
  difficulty: 'easy',
  category: 'math',
  stage: 'immersive',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  // The last heap is carried home, and both hoards are counted (COUNT in useRace.ts).
  arrivalMs: 4000,
  paidHints: [{ id: 'hold_magpie', cost: 1, labelKey: 'games.compare_sizes.hintHoldMagpieCost' }],
};

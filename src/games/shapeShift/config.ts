import type { GameConfig } from '../../types/game';

export const SHAPE_SHIFT_CONFIG: GameConfig = {
  id: 'shape_shift',
  title: 'SHAPE SHIFT',
  desc: 'Build figures from blocks',
  difficulty: 'easy',
  category: 'logic',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // The last figure comes alive first.
  arrivalMs: 2600,
  paidHints: [{ id: 'place', cost: 1, labelKey: 'games.shape_shift.hintPlace' }],
};

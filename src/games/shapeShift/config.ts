import type { GameConfig } from '../../types/game';

export const SHAPE_SHIFT_CONFIG: GameConfig = {
  id: 'shape_shift',
  title: 'SHAPE SHIFT',
  desc: 'Build shapes from pieces',
  difficulty: 'easy',
  category: 'logic',
  paidHints: [
    { id: 'outline', cost: 1, labelKey: 'games.shape_shift.hintOutlineCost' },
    { id: 'place', cost: 2, labelKey: 'games.shape_shift.hintPlacePieceCost' },
  ],
};

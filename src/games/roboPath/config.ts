import type { GameConfig } from '../../types/game';

export const ROBO_PATH_CONFIG: GameConfig = {
  id: 'robo_path',
  title: 'ROBO PATH',
  desc: 'Program the robot',
  difficulty: 'medium',
  category: 'logic',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  arrivalMs: 1800,
  paidHints: [{ id: 'next_card', cost: 1, labelKey: 'games.robo_path.hintNextCard' }],
};

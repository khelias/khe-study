import type { GameConfig } from '../../types/game';

export const BALANCE_SCALE_CONFIG: GameConfig = {
  id: 'balance_scale',
  title: 'SCALES',
  icon: 'Scale',
  emoji: '⚖️',
  desc: 'Balance the scales',
  difficulty: 'hard',
  category: 'math',
  stage: 'immersive',
  lightStage: true,
  crossing: true,
  tipSlot: 'top',
  paidHints: [{ id: 'show_sum', icon: '🟰', cost: 1, labelKey: 'games.balance_scale.hintSum' }],
};

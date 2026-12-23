import type { GameConfig } from '../../types/game';

export const PATTERN_CONFIG: GameConfig = {
  id: 'pattern',
  title: 'PATTERN TRAIN',
  desc: 'Continue the pattern',
  difficulty: 'easy',
  category: 'logic',
  paidHints: [{ id: 'eliminate', cost: 1, labelKey: 'games.pattern.hintEliminateCost' }],
};

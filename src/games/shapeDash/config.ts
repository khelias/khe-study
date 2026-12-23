import type { GameConfig } from '../../types/game';

export const SHAPE_DASH_CONFIG: GameConfig = {
  id: 'shape_dash',
  title: 'SHAPE DASH',
  desc: 'Jump, dodge, and answer geometry',
  difficulty: 'medium',
  category: 'logic',
  stage: 'immersive',
  barOver: true,
  paidHints: [{ id: 'reveal_gate', cost: 2, labelKey: 'games.shape_dash.hintRevealGateCost' }],
};

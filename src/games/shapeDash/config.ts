import type { GameConfig } from '../../types/game';

export const SHAPE_DASH_CONFIG: GameConfig = {
  id: 'shape_dash',
  title: 'SHAPE DASH',
  desc: 'Jump, dodge, and answer geometry',
  difficulty: 'medium',
  category: 'logic',
  tipPlacement: 'inline',
  paidHints: [
    { id: 'reveal_gate', cost: 2, labelKey: 'games.shape_dash.hintRevealGateCost' },
    { id: 'slow_time', cost: 3, labelKey: 'games.shape_dash.hintSlowTimeCost' },
  ],
};

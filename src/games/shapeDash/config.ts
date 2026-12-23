import type { GameConfig } from '../../types/game';

export const SHAPE_DASH_CONFIG: GameConfig = {
  id: 'shape_dash',
  title: 'SHAPE DASH',
  desc: 'Jump, dodge, and answer geometry',
  difficulty: 'medium',
  category: 'logic',
  stage: 'immersive',
  showsFirstMove: true,
  barOver: true,
  // The gate opens (OPEN_MS), the run home takes HOME_S, the nuts land (LAND), and a second to look.
  arrivalMs: 4000,
  paidHints: [{ id: 'reveal_gate', cost: 2, labelKey: 'games.shape_dash.hintRevealGateCost' }],
};

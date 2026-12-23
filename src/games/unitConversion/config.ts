import type { GameConfig } from '../../types/game';

export const UNIT_CONVERSION_CONFIG: GameConfig = {
  id: 'unit_conversion',
  title: 'UNITS',
  desc: 'Convert units',
  difficulty: 'medium',
  category: 'math',
  stage: 'raft',
  crossing: true,
  paidHints: [{ id: 'eliminate', cost: 1, labelKey: 'games.unit_conversion.hintEliminateCost' }],
};

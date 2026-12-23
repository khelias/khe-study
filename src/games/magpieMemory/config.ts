import type { GameConfig } from '../../types/game';

const DUEL = {
  category: 'memory',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // Who won is read first.
  arrivalMs: 2400,
} as const satisfies Partial<GameConfig>;

export const MEMORY_MATH_CONFIG: GameConfig = {
  ...DUEL,
  id: 'memory_math',
  title: 'MAGPIE SUMS',
  desc: 'Find sums and answers under the leaves',
  difficulty: 'medium',
  paidHints: [{ id: 'reveal_pair', cost: 1, labelKey: 'games.memory_math.hintRevealPairCost' }],
};

export const PICTURE_PAIRS_CONFIG: GameConfig = {
  ...DUEL,
  needsReading: true,
  id: 'picture_pairs',
  title: 'MAGPIE PAIRS',
  desc: 'Find pairs under the leaves',
  difficulty: 'easy',
  paidHints: [{ id: 'reveal_pair', cost: 1, labelKey: 'games.picture_pairs.hintRevealPairCost' }],
};

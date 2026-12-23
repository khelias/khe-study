import type { GameConfig } from '../../types/game';

export const PICTURE_PAIRS_CONFIG: GameConfig = {
  needsReading: true,
  id: 'picture_pairs',
  title: 'PICTURE PAIRS',
  desc: 'Match pictures and words',
  difficulty: 'easy',
  category: 'memory',
  paidHints: [
    {
      id: 'reveal_pair',
      cost: 1,
      labelKey: 'games.picture_pairs.hintRevealPairCost',
    },
  ],
};

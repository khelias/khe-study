import type { GameConfig } from '../../types/game';

export const BATTLELEARN_CONFIG: GameConfig = {
  id: 'battlelearn',
  title: 'BATTLELEARN',
  desc: 'Answer and sink ships',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'battlelearn',
  paidHints: [
    {
      id: 'reveal_empty',
      cost: 1,
      labelKey: 'games.battlelearn.hintRevealEmptyCost',
    },
    { id: 'reveal', cost: 3, labelKey: 'games.battlelearn.hintRevealCost' },
    { id: 'eliminate', cost: 1, labelKey: 'games.battlelearn.hintEliminateCost' },
  ],
};

export const BATTLELEARN_MULTIPLICATION_CONFIG: GameConfig = {
  id: 'battlelearn_multiplication',
  title: 'BATTLELEARN: MULTIPLICATION',
  desc: 'Sink ships with multiplication facts',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'battlelearn',
  paidHints: [
    {
      id: 'reveal_empty',
      cost: 1,
      labelKey: 'games.battlelearn.hintRevealEmptyCost',
    },
    { id: 'reveal', cost: 3, labelKey: 'games.battlelearn.hintRevealCost' },
    { id: 'eliminate', cost: 1, labelKey: 'games.battlelearn.hintEliminateCost' },
  ],
};

export const BATTLELEARN_MULTIPLICATION_1_5_CONFIG: GameConfig = {
  id: 'battlelearn_multiplication_1_5',
  title: 'BATTLELEARN: MULTIPLICATION 1-5',
  desc: 'Sink ships with multiplication facts 1-5',
  difficulty: 'easy',
  category: 'math',
  mechanic: 'battlelearn',
  paidHints: [
    {
      id: 'reveal_empty',
      cost: 1,
      labelKey: 'games.battlelearn.hintRevealEmptyCost',
    },
    { id: 'reveal', cost: 3, labelKey: 'games.battlelearn.hintRevealCost' },
    { id: 'eliminate', cost: 1, labelKey: 'games.battlelearn.hintEliminateCost' },
  ],
};

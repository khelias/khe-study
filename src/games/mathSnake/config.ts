import type { GameConfig } from '../../types/game';

/**
 * Snake-family bindings. One mechanic (MathSnakeView + mathSnake engine), six
 * skills. Each binding is a distinct menu card bound to a focused ArithmeticSpec
 * pack; adding a new operation / range is one pack + one binding, no engine code.
 */

export const ADDITION_SNAKE_CONFIG: GameConfig = {
  id: 'addition_snake',
  title: 'LIITMISUSS',
  desc: 'Liitmine kuni 20',
  difficulty: 'easy',
  category: 'math',
  mechanic: 'math_snake',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // The last number goes down first.
  arrivalMs: 1800,
  paidHints: [{ id: 'eliminate', cost: 1, labelKey: 'games.addition_snake.hintEliminateCost' }],
};

export const ADDITION_BIG_SNAKE_CONFIG: GameConfig = {
  id: 'addition_big_snake',
  title: 'SUUR LIITMISUSS',
  desc: 'Liitmine kuni 100',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'math_snake',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // The last number goes down first.
  arrivalMs: 1800,
  paidHints: [
    {
      id: 'eliminate',
      cost: 1,
      labelKey: 'games.addition_big_snake.hintEliminateCost',
    },
  ],
};

export const SUBTRACTION_SNAKE_CONFIG: GameConfig = {
  id: 'subtraction_snake',
  title: 'LAHUTUSUSS',
  desc: 'Lahutamine kuni 20',
  difficulty: 'easy',
  category: 'math',
  mechanic: 'math_snake',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // The last number goes down first.
  arrivalMs: 1800,
  paidHints: [
    {
      id: 'eliminate',
      cost: 1,
      labelKey: 'games.subtraction_snake.hintEliminateCost',
    },
  ],
};

export const SUBTRACTION_BIG_SNAKE_CONFIG: GameConfig = {
  id: 'subtraction_big_snake',
  title: 'SUUR LAHUTUSUSS',
  desc: 'Lahutamine kuni 100',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'math_snake',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // The last number goes down first.
  arrivalMs: 1800,
  paidHints: [
    {
      id: 'eliminate',
      cost: 1,
      labelKey: 'games.subtraction_big_snake.hintEliminateCost',
    },
  ],
};

export const MULTIPLICATION_SNAKE_CONFIG: GameConfig = {
  id: 'multiplication_snake',
  title: 'KORRUTUSUSS',
  desc: 'Korrutustabel 1–5',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'math_snake',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // The last number goes down first.
  arrivalMs: 1800,
  paidHints: [
    {
      id: 'eliminate',
      cost: 1,
      labelKey: 'games.multiplication_snake.hintEliminateCost',
    },
  ],
};

export const MULTIPLICATION_BIG_SNAKE_CONFIG: GameConfig = {
  id: 'multiplication_big_snake',
  title: 'SUUR KORRUTUSUSS',
  desc: 'Korrutustabel 1–10',
  difficulty: 'hard',
  category: 'math',
  mechanic: 'math_snake',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // The last number goes down first.
  arrivalMs: 1800,
  paidHints: [
    {
      id: 'eliminate',
      cost: 1,
      labelKey: 'games.multiplication_big_snake.hintEliminateCost',
    },
  ],
};

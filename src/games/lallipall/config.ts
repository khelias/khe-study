import type { GameConfig } from '../../types/game';

export const LALLIPALL_CONFIG: GameConfig = {
  id: 'lallipall',
  title: 'LALLIPALL',
  desc: 'Throw the bouncy ball and knock the crates down',
  difficulty: 'easy',
  // Of no school subject: a category without skills is no focus for a parent to choose.
  category: 'play',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  needsWebgl: true,
  // The view has shown the joy of the last track before it says that it is cleared.
  arrivalMs: 250,
  paidHints: [{ id: 'way', cost: 1, labelKey: 'games.lallipall.hintWay' }],
};

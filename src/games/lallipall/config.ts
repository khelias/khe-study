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
  needsWebgl: true,
  // The map takes the place of levels, and the view goes on by itself.
  sessionMode: 'continuous',
};

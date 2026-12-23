import type { GameConfig } from '../../types/game';

export const PATTERN_CONFIG: GameConfig = {
  id: 'pattern',
  title: 'SONG TRAIN',
  desc: 'Put the singers in order',
  difficulty: 'easy',
  category: 'logic',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  promptLow: 'sideways',
  // The last song fits, and everybody rejoices first.
  arrivalMs: 1900,
  paidHints: [{ id: 'show_place', cost: 1, labelKey: 'games.pattern.hintPlace' }],
};

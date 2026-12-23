import type { GameConfig } from '../../types/game';

export const SENTENCE_LOGIC_CONFIG: GameConfig = {
  needsReading: true,
  id: 'sentence_logic',
  title: 'HIDE AND SEEK',
  desc: 'Find who is where, then hide from the fox',
  difficulty: 'medium',
  category: 'language',
  stage: 'immersive',
  showsFirstMove: true,
  barOver: true,
  tipSlot: 'top',
  // The squirrel comes out of its heap after the fox gave up.
  arrivalMs: 2200,
  paidHints: [{ id: 'blow_leaves', cost: 1, labelKey: 'games.sentence_logic.hintBlowLeavesCost' }],
};

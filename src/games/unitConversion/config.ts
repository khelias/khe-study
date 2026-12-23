import type { GameConfig } from '../../types/game';

export const UNIT_CONVERSION_CONFIG: GameConfig = {
  id: 'unit_conversion',
  title: 'THE BRIDGE',
  desc: 'Build a bridge that fits exactly',
  difficulty: 'medium',
  category: 'math',
  stage: 'immersive',
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  // The last ones are seen to come over first.
  arrivalMs: 1900,
  paidHints: [{ id: 'show_rest', cost: 1, labelKey: 'games.unit_conversion.hintRest' }],
};

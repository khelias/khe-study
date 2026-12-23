import type { GameConfig } from '../../types/game';

export const TIME_MATCH_CONFIG: GameConfig = {
  needsReading: true,
  id: 'time_match',
  title: 'A DAY BY THE CLOCK',
  desc: 'Set the hands, and the day comes to life',
  difficulty: 'hard',
  category: 'math',
  stage: 'immersive',
  showsFirstMove: true,
  barOver: true,
  promptLow: true,
  tipSlot: 'top',
  // How near the last stop was is read first.
  arrivalMs: 2200,
  paidHints: [{ id: 'set_hour', cost: 1, labelKey: 'games.time_match.hintSetHourCost' }],
};

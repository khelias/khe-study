import type { GameConfig } from '../../types/game';

export const TIME_MATCH_CONFIG: GameConfig = {
  id: 'time_match',
  title: 'CLOCK GAME',
  icon: 'Clock3',
  emoji: '🕐',
  desc: 'Set the time',
  difficulty: 'hard',
  category: 'math',
  stage: 'raft',
  crossing: true,
  paidHints: [
    { id: 'eliminate', icon: '❌', cost: 1, labelKey: 'games.time_match.hintEliminateCost' },
  ],
};

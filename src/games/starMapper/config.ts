import type { GameConfig } from '../../types/game';

export const STAR_MAPPER_CONFIG: GameConfig = {
  id: 'star_mapper',
  title: 'TÄHISTAEVAS',
  desc: 'Learn the constellations of the Estonian sky',
  difficulty: 'medium',
  category: 'logic',
  stage: 'immersive',
  showsFirstMove: true,
  paidHints: [
    { id: 'shape', cost: 1, labelKey: 'starMapper.hints.shape' },
    { id: 'nextLine', cost: 2, labelKey: 'starMapper.hints.nextLine' },
    { id: 'hop', cost: 2, labelKey: 'starMapper.hints.hop' },
  ],
};

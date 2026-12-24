import type { ContentPack } from '../../types';
import { MATH_PATTERN_SEQUENCES_SKILL } from '../../skills/math';

/** A pattern as places in its row of singers, and the levels it is asked at. */
export interface PatternSequenceItem {
  id: string;
  cycle: readonly number[];
  minLevel: number;
  maxLevel?: number;
}

const TEMPLATES: readonly PatternSequenceItem[] = [
  { id: 'repeat_ab', cycle: [0, 1], minLevel: 1, maxLevel: 4 },
  { id: 'repeat_aab', cycle: [0, 0, 1], minLevel: 1, maxLevel: 4 },
  { id: 'repeat_abc', cycle: [0, 1, 2], minLevel: 3, maxLevel: 10 },
  { id: 'repeat_aabb', cycle: [0, 0, 1, 1], minLevel: 5, maxLevel: 12 },
  { id: 'repeat_abcd', cycle: [0, 1, 2, 3], minLevel: 5, maxLevel: 14 },
  { id: 'repeat_aabc', cycle: [0, 0, 1, 2], minLevel: 5 },
  { id: 'repeat_abac', cycle: [0, 1, 0, 2], minLevel: 11 },
  { id: 'repeat_aaab', cycle: [0, 0, 0, 1], minLevel: 13 },
  { id: 'repeat_aabbc', cycle: [0, 0, 1, 1, 2], minLevel: 15 },
  { id: 'repeat_ababc', cycle: [0, 1, 0, 1, 2], minLevel: 15 },
];

export const cyclesFor = (items: readonly PatternSequenceItem[], level: number) =>
  items
    .filter(({ minLevel, maxLevel = level }) => level >= minLevel && level <= maxLevel)
    .map(({ cycle }) => cycle);

export const MATH_PATTERN_SEQUENCES_PACK: ContentPack<PatternSequenceItem> = {
  id: 'math.pattern_sequences.core',
  skillId: MATH_PATTERN_SEQUENCES_SKILL.id,
  locale: 'et',
  version: '2.0.0',
  title: {
    et: 'Mustrijadad',
    en: 'Pattern sequences',
  },
  items: TEMPLATES,
};

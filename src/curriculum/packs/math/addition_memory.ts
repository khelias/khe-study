import { stageAt } from '../../levelLadder';
import type { ContentPack } from '../../types';
import { MATH_ADDITION_MEMORY_SKILL } from '../../skills/math';

/** What the pairs of a board are made of, all with different answers. */
export interface MemoryMathStage {
  fromLevel: number;
  /** Sums by their least and largest answer; `overTen` only those of two one-digit numbers over a ten. */
  sums?: { least: number; most: number; overTen?: true };
  /** Whole tens up to a hundred. */
  tens?: true;
  times?: true;
  /** Both of a pair are products while there are two ways to the answer: 3 × 4 and 2 × 6. */
  twoWays?: true;
}

const ITEMS: readonly MemoryMathStage[] = [
  {
    fromLevel: 1,
    sums: { least: 2, most: 7 },
  },
  {
    fromLevel: 3,
    sums: { least: 4, most: 10 },
  },
  {
    fromLevel: 5,
    sums: { least: 8, most: 20 },
  },
  {
    fromLevel: 9,
    sums: { least: 11, most: 18, overTen: true },
    tens: true,
  },
  {
    fromLevel: 13,
    times: true,
  },
  {
    fromLevel: 17,
    times: true,
    twoWays: true,
  },
];

export function getMemoryMathStage(
  items: readonly MemoryMathStage[],
  level: number,
): MemoryMathStage {
  const stage = stageAt(items, level);
  if (!stage) throw new Error(`No memory math stage found for level ${level}`);
  return stage;
}

export const MATH_ADDITION_MEMORY_PACK: ContentPack<MemoryMathStage> = {
  id: 'math.addition_memory.core',
  skillId: MATH_ADDITION_MEMORY_SKILL.id,
  locale: 'et',
  version: '3.0.0',
  title: {
    et: 'Haraka summade astmestik',
    en: 'Magpie sums progression',
  },
  items: ITEMS,
};

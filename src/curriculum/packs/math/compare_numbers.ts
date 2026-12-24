import type { ContentPack } from '../../types';
import { MATH_COMPARE_NUMBERS_SKILL } from '../../skills/math';

/** A sum within 20 or 100, a difference within 100, a product of the times tables, or a part as in ½ 36. */
export type NutTask = 'sum20' | 'sum100' | 'less100' | 'times' | 'part';

export type CompareNumberAnswer = 'left' | 'right' | 'equal';

export interface CompareNumberStageItem {
  minLevel: number;
  maxLevel?: number;
  maxValue: number;
  minDifference: number;
  equalChance: number;
  /** Each heap says its number; without it the nuts are counted. */
  showNumbers: boolean;
  symbolOptions: readonly CompareNumberAnswer[];
  /** What some of the heaps say in place of a number. */
  tasks?: readonly NutTask[];
}

const ITEMS: readonly CompareNumberStageItem[] = [
  {
    minLevel: 1,
    maxLevel: 1,
    maxValue: 6,
    minDifference: 2,
    equalChance: 0,
    showNumbers: false,
    symbolOptions: ['left', 'right'],
  },
  {
    minLevel: 2,
    maxLevel: 2,
    maxValue: 6,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: false,
    symbolOptions: ['left', 'right', 'equal'],
  },
  {
    minLevel: 3,
    maxLevel: 4,
    maxValue: 10,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: true,
    symbolOptions: ['left', 'right', 'equal'],
  },
  {
    minLevel: 5,
    maxLevel: 6,
    maxValue: 100,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: true,
    symbolOptions: ['left', 'right', 'equal'],
  },
  {
    minLevel: 7,
    maxLevel: 8,
    maxValue: 100,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: true,
    symbolOptions: ['left', 'right', 'equal'],
    tasks: ['sum20'],
  },
  {
    minLevel: 9,
    maxLevel: 10,
    maxValue: 1_000,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: true,
    symbolOptions: ['left', 'right', 'equal'],
    tasks: ['sum100'],
  },
  {
    minLevel: 11,
    maxLevel: 12,
    maxValue: 1_000,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: true,
    symbolOptions: ['left', 'right', 'equal'],
    tasks: ['sum100', 'less100'],
  },
  {
    minLevel: 13,
    maxLevel: 14,
    maxValue: 10_000,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: true,
    symbolOptions: ['left', 'right', 'equal'],
    tasks: ['sum100', 'less100'],
  },
  {
    minLevel: 15,
    maxLevel: 16,
    maxValue: 10_000,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: true,
    symbolOptions: ['left', 'right', 'equal'],
    tasks: ['times'],
  },
  {
    minLevel: 17,
    maxValue: 10_000,
    minDifference: 1,
    equalChance: 0.2,
    showNumbers: true,
    symbolOptions: ['left', 'right', 'equal'],
    tasks: ['part'],
  },
];

export function getCompareNumberStage(
  items: readonly CompareNumberStageItem[],
  effectiveLevel: number,
): CompareNumberStageItem {
  const stage = items.find(
    (item) =>
      effectiveLevel >= item.minLevel &&
      (item.maxLevel === undefined || effectiveLevel <= item.maxLevel),
  );
  if (!stage) {
    throw new Error(`No compare number stage found for level ${effectiveLevel}`);
  }
  return stage;
}

export const MATH_COMPARE_NUMBERS_PACK: ContentPack<CompareNumberStageItem> = {
  id: 'math.compare_numbers.core',
  skillId: MATH_COMPARE_NUMBERS_SKILL.id,
  locale: 'et',
  version: '1.1.0',
  title: {
    et: 'Arvude võrdlemise astmed',
    en: 'Comparing numbers stages',
  },
  items: ITEMS,
};

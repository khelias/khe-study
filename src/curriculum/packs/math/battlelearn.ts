import type { ContentPack } from '../../types';
import {
  MATH_MIXED_PROBLEM_SOLVING_SKILL,
  MATH_MULTIPLICATION_1_TO_10_SKILL,
  MATH_MULTIPLICATION_1_TO_5_SKILL,
} from '../../skills/math';
import { stageAt } from '../../levelLadder';
import { SHIP_STORIES, type ShipStoryItem, type StoryKind } from './shipStories';

export type BattleLearnCellContentType = 'empty' | 'star' | 'heart';

/** What a question asks: ships to count, bare numbers, or a word problem of a kind. */
export type BattleLearnQuestionKind =
  'count_ships' | 'sum' | 'missing_number' | 'times_fact' | 'share_fact' | StoryKind;

/** The board from a level on, until the next stage. */
export interface BattleLearnBoardStageItem {
  kind: 'board_stage';
  fromLevel: number;
  gridSize: number;
  shipLengths: readonly number[];
}

export interface BattleLearnCellDistributionItem {
  kind: 'cell_distribution';
  weights: readonly {
    cell: BattleLearnCellContentType;
    weight: number;
  }[];
}

/** The questions from a level on, until the next stage; a kind named twice comes twice as often. */
export interface BattleLearnQuestionStageItem {
  kind: 'question_stage';
  fromLevel: number;
  questionKinds: readonly BattleLearnQuestionKind[];
  /** Instead of them for a child who does not read, where they hold word problems. */
  wordless?: readonly BattleLearnQuestionKind[];
}

/** The times tables a pack keeps to, opened one after another (`src/engine/numberLadder.ts`). */
export interface BattleLearnTablesItem {
  kind: 'tables';
  upTo: 5 | 10;
}

export type BattleLearnCurriculumItem =
  | BattleLearnBoardStageItem
  | BattleLearnCellDistributionItem
  | BattleLearnQuestionStageItem
  | BattleLearnTablesItem
  | ShipStoryItem;

const ITEMS: readonly BattleLearnCurriculumItem[] = [
  { kind: 'board_stage', fromLevel: 1, gridSize: 4, shipLengths: [2] },
  { kind: 'board_stage', fromLevel: 2, gridSize: 4, shipLengths: [2, 2] },
  { kind: 'board_stage', fromLevel: 4, gridSize: 5, shipLengths: [3, 2] },
  { kind: 'board_stage', fromLevel: 8, gridSize: 6, shipLengths: [3, 2, 2] },
  { kind: 'board_stage', fromLevel: 11, gridSize: 7, shipLengths: [4, 3, 2] },
  { kind: 'board_stage', fromLevel: 16, gridSize: 7, shipLengths: [4, 3, 3, 2] },
  {
    kind: 'cell_distribution',
    weights: [
      { cell: 'empty', weight: 0.87 },
      { cell: 'star', weight: 0.1 },
      { cell: 'heart', weight: 0.03 },
    ],
  },
  { kind: 'question_stage', fromLevel: 1, questionKinds: ['count_ships', 'count_ships', 'sum'] },
  { kind: 'question_stage', fromLevel: 2, questionKinds: ['count_ships', 'sum', 'sum'] },
  {
    kind: 'question_stage',
    fromLevel: 3,
    questionKinds: ['one_step', 'sum'],
    wordless: ['count_ships', 'sum', 'sum'],
  },
  {
    kind: 'question_stage',
    fromLevel: 5,
    questionKinds: ['one_step', 'one_step_harder', 'one_step_harder', 'missing_number'],
    wordless: ['sum', 'sum', 'missing_number'],
  },
  {
    kind: 'question_stage',
    fromLevel: 9,
    questionKinds: ['two_steps', 'two_steps', 'times'],
    wordless: ['sum', 'missing_number'],
  },
  {
    kind: 'question_stage',
    fromLevel: 13,
    questionKinds: ['times', 'share', 'share_fact'],
    wordless: ['sum', 'missing_number'],
  },
  {
    kind: 'question_stage',
    fromLevel: 17,
    questionKinds: ['two_steps_times'],
    wordless: ['sum', 'missing_number'],
  },
  ...SHIP_STORIES,
];

const MULTIPLICATION_SHARED_ITEMS: readonly BattleLearnCurriculumItem[] = [
  { kind: 'board_stage', fromLevel: 1, gridSize: 4, shipLengths: [2] },
  { kind: 'board_stage', fromLevel: 3, gridSize: 5, shipLengths: [3, 2] },
  { kind: 'board_stage', fromLevel: 9, gridSize: 6, shipLengths: [3, 2, 2] },
  { kind: 'board_stage', fromLevel: 13, gridSize: 7, shipLengths: [4, 3, 2] },
  { kind: 'board_stage', fromLevel: 16, gridSize: 7, shipLengths: [4, 3, 3, 2] },
  {
    kind: 'cell_distribution',
    weights: [
      { cell: 'empty', weight: 0.88 },
      { cell: 'star', weight: 0.09 },
      { cell: 'heart', weight: 0.03 },
    ],
  },
  {
    kind: 'question_stage',
    fromLevel: 1,
    questionKinds: ['times_fact', 'times'],
    wordless: ['times_fact'],
  },
  {
    kind: 'question_stage',
    fromLevel: 5,
    questionKinds: ['times_fact', 'times', 'share_fact', 'share'],
    wordless: ['times_fact', 'share_fact'],
  },
  ...SHIP_STORIES.filter(({ asks }) => asks === 'times' || asks === 'share'),
];

const MULTIPLICATION_ITEMS: readonly BattleLearnCurriculumItem[] = [
  ...MULTIPLICATION_SHARED_ITEMS,
  { kind: 'tables', upTo: 10 },
];

const MULTIPLICATION_1_5_ITEMS: readonly BattleLearnCurriculumItem[] = [
  ...MULTIPLICATION_SHARED_ITEMS,
  { kind: 'tables', upTo: 5 },
];

export function getBattleLearnBoardStage(
  items: readonly BattleLearnCurriculumItem[],
  level: number,
): BattleLearnBoardStageItem {
  const boards = items.filter(
    (item): item is BattleLearnBoardStageItem => item.kind === 'board_stage',
  );
  const stage = stageAt(boards, level);
  if (!stage) throw new Error(`Missing BattleLearn board for level ${level}`);
  return stage;
}

export function getBattleLearnCellDistribution(
  items: readonly BattleLearnCurriculumItem[],
): BattleLearnCellDistributionItem {
  const distribution = items.find(
    (item): item is BattleLearnCellDistributionItem => item.kind === 'cell_distribution',
  );
  if (!distribution) {
    throw new Error('Missing BattleLearn cell distribution');
  }
  return distribution;
}

export function getBattleLearnQuestionStage(
  items: readonly BattleLearnCurriculumItem[],
  level: number,
): BattleLearnQuestionStageItem {
  const questions = items.filter(
    (item): item is BattleLearnQuestionStageItem => item.kind === 'question_stage',
  );
  const stage = stageAt(questions, level);
  if (!stage) throw new Error(`Missing BattleLearn question stage for level ${level}`);
  return stage;
}

/** The kinds a level asks; a child who does not read gets no word problem. */
export function questionKindsAt(
  items: readonly BattleLearnCurriculumItem[],
  level: number,
  reads: boolean,
): readonly BattleLearnQuestionKind[] {
  const { questionKinds, wordless = questionKinds } = getBattleLearnQuestionStage(items, level);
  return reads ? questionKinds : wordless;
}

export const getShipStories = (items: readonly BattleLearnCurriculumItem[]): ShipStoryItem[] =>
  items.filter((item): item is ShipStoryItem => item.kind === 'story');

/** A mixed pack has none. */
export const findTables = (
  items: readonly BattleLearnCurriculumItem[],
): BattleLearnTablesItem | undefined =>
  items.find((item): item is BattleLearnTablesItem => item.kind === 'tables');

export const MATH_BATTLELEARN_PACK: ContentPack<BattleLearnCurriculumItem> = {
  id: 'math.mixed_problem_solving.battlelearn',
  skillId: MATH_MIXED_PROBLEM_SOLVING_SKILL.id,
  locale: 'et',
  version: '1.0.0',
  title: {
    et: 'BattleLearni probleemülesannete astmestik',
    en: 'BattleLearn problem progression',
  },
  items: ITEMS,
};

export const MATH_BATTLELEARN_MULTIPLICATION_PACK: ContentPack<BattleLearnCurriculumItem> = {
  id: 'math.multiplication_1_10.battlelearn',
  skillId: MATH_MULTIPLICATION_1_TO_10_SKILL.id,
  locale: 'et',
  version: '1.0.0',
  title: {
    et: 'Laevade uputamise korrutustabel',
    en: 'BattleLearn multiplication table',
  },
  items: MULTIPLICATION_ITEMS,
};

export const MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK: ContentPack<BattleLearnCurriculumItem> = {
  id: 'math.multiplication_1_5.battlelearn',
  skillId: MATH_MULTIPLICATION_1_TO_5_SKILL.id,
  locale: 'et',
  version: '1.0.0',
  title: {
    et: 'Laevade uputamise korrutustabel 1-5',
    en: 'BattleLearn multiplication 1-5',
  },
  items: MULTIPLICATION_1_5_ITEMS,
};

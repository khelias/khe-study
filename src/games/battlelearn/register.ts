/**
 * BattleLearn family registrations. See src/games/balanceScale/register.ts for
 * the established colocation pattern (ADR-0001).
 *
 * One mechanic (BattleLearnView + battlelearn engine + question helpers), three
 * bindings: a mixed-problem default plus two multiplication packs. All three
 * share the generator/validator/view; only the skill + content pack differ.
 */

import {
  MATH_MIXED_PROBLEM_SOLVING_SKILL,
  MATH_MULTIPLICATION_1_TO_5_SKILL,
  MATH_MULTIPLICATION_1_TO_10_SKILL,
} from '../../curriculum/skills/math';
import {
  MATH_BATTLELEARN_PACK,
  MATH_BATTLELEARN_MULTIPLICATION_PACK,
  MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK,
} from '../../curriculum/packs/math/battlelearn';
import { gameRegistry, type NextProblemContext } from '../registry';
import {
  BATTLELEARN_CONFIG,
  BATTLELEARN_MULTIPLICATION_CONFIG,
  BATTLELEARN_MULTIPLICATION_1_5_CONFIG,
} from './config';
import { generateBattleLearn } from './generator';
import { generateBattleLearnQuestion, questionName } from './questions';
import { validateBattleLearn } from './validator';
import { BattleLearnView } from './View';
import { battleLearnObjective } from './objective';
import type { BattleLearnProblem } from '../../types/game';

const cloneProblem = (p: BattleLearnProblem): BattleLearnProblem => ({
  ...p,
  cellGrid: p.cellGrid.map((row) => [...row]),
  revealed: p.revealed.map((pos) => [...pos] as [number, number]),
  ships: p.ships.map((ship) => ({
    ...ship,
    positions: ship.positions.map((pos) => [...pos] as [number, number]),
  })),
});

/** The next question goes on the board as it is by then, with the shots fired since the answer. */
const nextProblem = (
  board: BattleLearnProblem,
  { level, rng, contentPackId, rested }: NextProblemContext,
): BattleLearnProblem | null =>
  board.gameWon ? null : generateBattleLearnQuestion(board, level, rng, contentPackId, rested);

const questionKey = ({ question }: BattleLearnProblem): string => questionName(question);
const itemsOf = ({ question }: BattleLearnProblem): string[] => [questionName(question)];

// BattleLearn (profile-based difficulty in generator)
gameRegistry.register({
  id: 'battlelearn',
  round: { kind: 'board', size: 1, countsOn: 'win' },
  component: BattleLearnView,
  generator: generateBattleLearn,
  config: BATTLELEARN_CONFIG,
  validator: validateBattleLearn,
  skillIds: [MATH_MIXED_PROBLEM_SOLVING_SKILL.id],
  contentPackId: MATH_BATTLELEARN_PACK.id,
  cloneProblem,
  nextProblem,
  questionKey,
  itemsOf,
  sessionObjective: battleLearnObjective,
});

gameRegistry.register({
  id: 'battlelearn_multiplication',
  round: { kind: 'board', size: 1, countsOn: 'win' },
  component: BattleLearnView,
  generator: generateBattleLearn,
  config: BATTLELEARN_MULTIPLICATION_CONFIG,
  validator: validateBattleLearn,
  skillIds: [MATH_MULTIPLICATION_1_TO_10_SKILL.id],
  contentPackId: MATH_BATTLELEARN_MULTIPLICATION_PACK.id,
  cloneProblem,
  nextProblem,
  questionKey,
  itemsOf,
  sessionObjective: battleLearnObjective,
});

gameRegistry.register({
  id: 'battlelearn_multiplication_1_5',
  round: { kind: 'board', size: 1, countsOn: 'win' },
  component: BattleLearnView,
  generator: generateBattleLearn,
  config: BATTLELEARN_MULTIPLICATION_1_5_CONFIG,
  validator: validateBattleLearn,
  skillIds: [MATH_MULTIPLICATION_1_TO_5_SKILL.id],
  contentPackId: MATH_BATTLELEARN_MULTIPLICATION_1_5_PACK.id,
  cloneProblem,
  nextProblem,
  questionKey,
  itemsOf,
  sessionObjective: battleLearnObjective,
});

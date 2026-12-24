/**
 * BattleLearn question generators.
 *
 * Extracted from `generators.ts` to keep that file focused on the per-game
 * generator dispatch table. The exported `generateBattleLearnQuestion` is
 * called from `useAnswerHandler` when a player answers and the next question
 * needs to be issued without rebuilding the board.
 *
 * The internal helpers (`generateBattleLearnQuestionForStage`,
 * `generateBattleLearnOptions`, `shuffleOptionsWithCorrect`) are also
 * exported because the `battlelearn` generator in `generators.ts` uses them
 * to build the initial problem.
 */

import { getPackItems } from '../../curriculum';
import { getTrackLevel } from '../../curriculum/levelLadder';
import {
  MATH_BATTLELEARN_PACK,
  findBattleLearnMultiplicationFactStage,
  getBattleLearnMultiplicationFactStage,
  getBattleLearnQuestionStage,
  getBattleLearnSequencePatterns,
  type BattleLearnCurriculumItem,
  type BattleLearnQuestionFlow,
  type BattleLearnQuestionKind,
} from '../../curriculum/packs/math/battlelearn';
import { getTranslations } from '../../i18n/index';
import { leastMet, nothingMet, type Rested } from '../../engine/rested';
import { randomInt, shuffle } from '../../engine/rng';
import type { BattleLearnProblem, BattleLearnQuestion, RngFunction } from '../../types/game';

/**
 * BattleLearn Question Generators
 * These functions generate different types of questions for the BattleLearn game
 */

// Helper to format translation with parameters
function formatQuestion(template: string, params: Record<string, string | number>): string {
  let result = template;
  for (const [key, value] of Object.entries(params)) {
    result = result.split(`{${key}}`).join(String(value));
  }
  return result;
}

interface GeneratedBattleLearnQuestion {
  prompt: string;
  correctAnswer: number | string;
  shipsToCount?: number;
}

export function generateBattleLearnQuestionForStage(
  curriculumItems: readonly BattleLearnCurriculumItem[],
  flow: BattleLearnQuestionFlow,
  level: number,
  rng: RngFunction,
  gridSize: number,
): GeneratedBattleLearnQuestion {
  const kind = pickQuestionKind(curriculumItems, flow, level, rng);
  return generateBattleLearnQuestionByKind(kind, curriculumItems, level, rng, gridSize);
}

function pickQuestionKind(
  curriculumItems: readonly BattleLearnCurriculumItem[],
  flow: BattleLearnQuestionFlow,
  level: number,
  rng: RngFunction,
): BattleLearnQuestionKind {
  const { track, stageLevel } = getTrackLevel(level);
  const { questionKinds } = getBattleLearnQuestionStage(curriculumItems, flow, track, stageLevel);
  return questionKinds[Math.floor(rng() * questionKinds.length)]!;
}

/** What waits to be asked again, or else the least met question of a kind. */
export function dealQuestion(
  curriculumItems: readonly BattleLearnCurriculumItem[],
  flow: BattleLearnQuestionFlow,
  level: number,
  rng: RngFunction,
  gridSize: number,
  rested: Rested,
): GeneratedBattleLearnQuestion {
  const namesOf = (one: GeneratedBattleLearnQuestion) => [questionName(one)];
  if (rested.anyDue) {
    const again = leastMet(
      () => generateBattleLearnQuestionForStage(curriculumItems, flow, level, rng, gridSize),
      namesOf,
      rested,
    );
    if (rested.isDue(questionName(again))) return again;
  }
  // "How many ships?" has few numbers, so by the memory alone it would soon stay away: the kind is dealt first.
  const kind = pickQuestionKind(curriculumItems, flow, level, rng);
  return leastMet(
    () => generateBattleLearnQuestionByKind(kind, curriculumItems, level, rng, gridSize),
    namesOf,
    rested,
  );
}

function generateBattleLearnQuestionByKind(
  kind: BattleLearnQuestionKind,
  curriculumItems: readonly BattleLearnCurriculumItem[],
  level: number,
  rng: RngFunction,
  gridSize: number,
): GeneratedBattleLearnQuestion {
  switch (kind) {
    case 'count_ships':
      return generateCountShipsQuestion(level, rng);
    case 'simple_addition':
      return generateSimpleAddition(level, rng);
    case 'simple_subtraction':
      return generateSimpleSubtraction(level, rng);
    case 'greater_than':
      return generateGreaterThanQuestion(level, rng);
    case 'less_than':
      return generateLessThanQuestion(level, rng);
    case 'ammunition':
      return generateAmmunitionQuestion(level, rng);
    case 'missing_number_add':
      return generateMissingNumber(level, rng);
    case 'missing_number_sub':
      return generateMissingNumberSub(level, rng);
    case 'word_problem_1':
      return generateWordProblem1(level, rng);
    case 'word_problem_2':
      return generateWordProblem2(level, rng);
    case 'two_step':
      return generateTwoStepProblem(level, rng);
    case 'time_problem':
      return generateTimeProblem(level, rng);
    case 'coin_problem':
      return generateCoinProblem(level, rng);
    case 'navigate':
      return generateNavigateQuestion(level, rng, gridSize);
    case 'sequence_next':
      return generateSequenceQuestion(level, rng, curriculumItems);
    case 'area':
      return generateAreaProblem(level, rng);
    case 'perimeter':
      return generatePerimeterProblem(level, rng);
    case 'word_problem_3':
      return generateWordProblem3(level, rng);
    case 'logic_puzzle':
      return generateLogicPuzzle(level, rng);
    case 'pattern_next':
      return generatePatternQuestion(level, rng, curriculumItems);
    case 'distance':
      return generateDistanceQuestion(level, rng, gridSize);
    case 'multi_move':
      return generateMultiMoveQuestion(level, rng, gridSize);
    case 'fleet_multiply':
      return generateFleetMultiplyQuestion(level, rng, curriculumItems);
    case 'multiplication_fact':
      return generateMultiplicationFactQuestion(level, rng, curriculumItems);
    case 'formation_count':
      return generateFormationCount(level, rng);
    case 'vector_add':
      return generateVectorAddition(level, rng);
  }
  const exhaustive: never = kind;
  void exhaustive;
  throw new Error('Unsupported BattleLearn question kind');
}

function generateBattleLearnOptions(
  correctAnswer: number | string,
  gridSize: number,
  rng: RngFunction,
): string[] {
  if (typeof correctAnswer === 'string' && /^[A-H]\d+$/.test(correctAnswer)) {
    return generateCoordinateOptions(correctAnswer, gridSize, rng);
  }
  if (correctAnswer === '>' || correctAnswer === '<' || correctAnswer === '=') {
    return ['>', '<', '='];
  }
  return generateOptions(correctAnswer as number, 4, rng);
}

// Starter Profile Question Generators (Level 1-3: Basic counting/arithmetic)

function generateCountShipsQuestion(level: number, rng: RngFunction): GeneratedBattleLearnQuestion {
  const t = getTranslations();
  const most = Math.min(level + 4, 10);
  const shipCount = randomInt(2, most, rng);
  return {
    prompt: t.battlelearn.questions.countShips,
    correctAnswer: shipCount,
    shipsToCount: shipCount,
  };
}

function generateSimpleAddition(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const a = Math.floor(rng() * 5) + 1;
  const b = Math.floor(rng() * 5) + 1;
  return {
    prompt: formatQuestion(t.battlelearn.questions.simpleAddition, { a, b }),
    correctAnswer: a + b,
  };
}

function generateSimpleSubtraction(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const a = Math.floor(rng() * 10) + 5;
  const b = Math.floor(rng() * (a - 1)) + 1;
  return {
    prompt: formatQuestion(t.battlelearn.questions.simpleSubtraction, { a, b }),
    correctAnswer: a - b,
  };
}

/** Two to compare, never the same twice. */
function twoNumbers(rng: RngFunction): [number, number] {
  const a = randomInt(1, 10, rng);
  const b = randomInt(1, 9, rng);
  return [a, b < a ? b : b + 1];
}

function generateGreaterThanQuestion(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const [a, b] = twoNumbers(rng);
  const larger = Math.max(a, b);
  return {
    prompt: formatQuestion(t.battlelearn.questions.greaterThan, { a, b }),
    correctAnswer: larger,
  };
}

function generateLessThanQuestion(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const [a, b] = twoNumbers(rng);
  const smaller = Math.min(a, b);
  return {
    prompt: formatQuestion(t.battlelearn.questions.lessThan, { a, b }),
    correctAnswer: smaller,
  };
}

// Starter Profile Question Generators (Level 4-6: Subtraction/addition)

function generateAmmunitionQuestion(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const total = Math.floor(rng() * 10) + 10;
  const fired = Math.floor(rng() * 5) + 3;
  return {
    prompt: formatQuestion(t.battlelearn.questions.ammunition, { total, fired }),
    correctAnswer: total - fired,
  };
}

function generateMissingNumber(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const a = Math.floor(rng() * 10) + 1;
  const missing = Math.floor(rng() * 10) + 1;
  const result = a + missing;
  return {
    prompt: formatQuestion(t.battlelearn.questions.missingNumber, { a, result }),
    correctAnswer: missing,
  };
}

function generateMissingNumberSub(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const a = Math.floor(rng() * 15) + 5;
  const result = Math.floor(rng() * (a - 1)) + 1;
  const missing = a - result;
  return {
    prompt: formatQuestion(t.battlelearn.questions.missingNumberSub, { a, result }),
    correctAnswer: missing,
  };
}

function generateTimeProblem(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const start = Math.floor(rng() * 12) + 1;
  const duration = Math.floor(rng() * 4) + 2;
  const end = start + duration;
  return {
    prompt: formatQuestion(t.battlelearn.questions.timeProblem, { start, duration }),
    correctAnswer: end > 24 ? end - 24 : end,
  };
}

function generateCoinProblem(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const count = Math.floor(rng() * 10) + 2;
  const value = Math.floor(rng() * 5) + 1;
  return {
    prompt: formatQuestion(t.battlelearn.questions.coinProblem, { count, value }),
    correctAnswer: count * value,
  };
}

function generateLogicPuzzle(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: string } {
  const t = getTranslations();
  // Template is "If a > b and b > c, then a ? c" so we need a > b > c; answer is ">"
  const c = Math.floor(rng() * 5) + 1;
  const b = Math.floor(rng() * 4) + c + 1;
  const a = Math.floor(rng() * 4) + b + 1;
  return {
    prompt: formatQuestion(t.battlelearn.questions.logicPuzzle, { a, b, c }),
    correctAnswer: '>',
  };
}

function generateWordProblem1(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const a = Math.floor(rng() * 5) + 2;
  const b = Math.floor(rng() * 5) + 2;
  return {
    prompt: formatQuestion(t.battlelearn.questions.wordProblem1, { a, b }),
    correctAnswer: a + b,
  };
}

function generateWordProblem2(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const total = Math.floor(rng() * 10) + 10;
  const left = Math.floor(rng() * (total - 2)) + 1;
  return {
    prompt: formatQuestion(t.battlelearn.questions.wordProblem2, { total, left }),
    correctAnswer: total - left,
  };
}

function generateTwoStepProblem(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const initial = Math.floor(rng() * 5) + 5;
  const a = Math.floor(rng() * 3) + 1;
  const b = Math.floor(rng() * 3) + 1;
  return {
    prompt: formatQuestion(t.battlelearn.questions.twoStep, { a, b, initial }),
    correctAnswer: initial + a - b,
  };
}

// Starter Profile Question Generators (Level 7+: Coordinates/logic)

function generateNavigateQuestion(
  _level: number,
  rng: RngFunction,
  gridSize: number,
): { prompt: string; correctAnswer: string } {
  const t = getTranslations();
  const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const directions = ['navigate', 'navigateLeft', 'navigateUp', 'navigateDown'] as const;
  const direction = directions[Math.floor(rng() * directions.length)]!;
  const moves = Math.floor(rng() * 2) + 1;

  if (direction === 'navigate') {
    const startCol = Math.floor(rng() * Math.max(1, gridSize - 1 - moves));
    const startRow = Math.floor(rng() * gridSize) + 1;
    const correctCol = cols[Math.min(startCol + moves, gridSize - 1)];
    const start = `${cols[startCol]}${startRow}`;
    return {
      prompt: formatQuestion(t.battlelearn.questions.navigate, { start, moves }),
      correctAnswer: `${correctCol}${startRow}`,
    };
  }
  if (direction === 'navigateLeft') {
    const startCol = Math.floor(rng() * Math.max(1, gridSize - 1 - moves)) + moves;
    const startRow = Math.floor(rng() * gridSize) + 1;
    const correctCol = cols[Math.max(0, startCol - moves)];
    const start = `${cols[startCol]}${startRow}`;
    return {
      prompt: formatQuestion(t.battlelearn.questions.navigateLeft, { start, moves }),
      correctAnswer: `${correctCol}${startRow}`,
    };
  }
  if (direction === 'navigateUp') {
    const startCol = Math.floor(rng() * Math.min(gridSize, cols.length));
    const startRow = Math.floor(rng() * Math.max(1, gridSize - moves)) + moves + 1; // so startRow - moves >= 1
    const correctRow = startRow - moves;
    const start = `${cols[startCol]}${startRow}`;
    return {
      prompt: formatQuestion(t.battlelearn.questions.navigateUp, { start, moves }),
      correctAnswer: `${cols[startCol]}${correctRow}`,
    };
  }
  // navigateDown
  const startCol = Math.floor(rng() * Math.min(gridSize, cols.length));
  const startRow = Math.floor(rng() * Math.max(1, gridSize - moves)) + 1; // so startRow + moves <= gridSize
  const correctRow = startRow + moves;
  const start = `${cols[startCol]}${startRow}`;
  return {
    prompt: formatQuestion(t.battlelearn.questions.navigateDown, { start, moves }),
    correctAnswer: `${cols[startCol]}${correctRow}`,
  };
}

function generateSequenceQuestion(
  level: number,
  rng: RngFunction,
  curriculumItems: readonly BattleLearnCurriculumItem[],
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const group = getTrackLevel(level).track === 'starter' ? 'starter_sequence' : 'advanced_pattern';
  const patterns = getBattleLearnSequencePatterns(curriculumItems, group);
  const pattern = patterns[Math.floor(rng() * patterns.length)]!;
  return {
    prompt: formatQuestion(t.battlelearn.questions.sequenceNext, {
      sequence: pattern.sequence.join(', '),
    }),
    correctAnswer: pattern.answer,
  };
}

function generateAreaProblem(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const width = Math.floor(rng() * 4) + 2;
  const height = Math.floor(rng() * 4) + 2;
  return {
    prompt: formatQuestion(t.battlelearn.questions.areaProblem, { width, height }),
    correctAnswer: width * height,
  };
}

function generatePerimeterProblem(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const width = Math.floor(rng() * 4) + 2;
  const height = Math.floor(rng() * 4) + 2;
  return {
    prompt: formatQuestion(t.battlelearn.questions.perimeterProblem, { width, height }),
    correctAnswer: 2 * (width + height),
  };
}

// Advanced Profile Question Generators (Level 1-5)

function generatePatternQuestion(
  _level: number,
  rng: RngFunction,
  curriculumItems: readonly BattleLearnCurriculumItem[],
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const patterns = getBattleLearnSequencePatterns(curriculumItems, 'advanced_pattern');
  const pattern = patterns[Math.floor(rng() * patterns.length)]!;
  return {
    prompt: formatQuestion(t.battlelearn.questions.patternNext, {
      pattern: pattern.sequence.join(', '),
    }),
    correctAnswer: pattern.answer,
  };
}

function generateDistanceQuestion(
  _level: number,
  rng: RngFunction,
  gridSize: number,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const useRow = rng() < 0.5;
  // Far enough from the far edge for the two to be at least two squares apart.
  const col1 = Math.floor(rng() * (gridSize - 2));
  const row1 = Math.floor(rng() * (gridSize - 2)) + 1;

  if (useRow) {
    // Same column, different rows
    const row2 = Math.min(row1 + Math.floor(rng() * 3) + 2, gridSize);
    const distance = Math.abs(row2 - row1);
    const coord1 = `${cols[col1]}${row1}`;
    const coord2 = `${cols[col1]}${row2}`;
    return {
      prompt: formatQuestion(t.battlelearn.questions.distance, {
        coord1,
        coord2,
      }),
      correctAnswer: distance,
    };
  } else {
    // Same row, different columns
    const col2 = Math.min(col1 + Math.floor(rng() * 3) + 2, gridSize - 1);
    const distance = Math.abs(col2 - col1);
    const coord1 = `${cols[col1]}${row1}`;
    const coord2 = `${cols[col2]}${row1}`;
    return {
      prompt: formatQuestion(t.battlelearn.questions.distance, {
        coord1,
        coord2,
      }),
      correctAnswer: distance,
    };
  }
}

function generateWordProblem3(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const ships = Math.floor(rng() * 4) + 2;
  const perShip = Math.floor(rng() * 5) + 3;
  return {
    prompt: formatQuestion(t.battlelearn.questions.wordProblem3, { ships, perShip }),
    correctAnswer: ships * perShip,
  };
}

// Advanced Profile Question Generators (Level 6-10)

function generateMultiMoveQuestion(
  _level: number,
  rng: RngFunction,
  gridSize: number,
): { prompt: string; correctAnswer: string } {
  const t = getTranslations();
  const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const colMoves = randomInt(1, 2, rng);
  const rowMoves = randomInt(1, 2, rng);
  // The way stays on the board.
  const startCol = randomInt(0, gridSize - 1 - colMoves, rng);
  const startRow = randomInt(1 + rowMoves, gridSize, rng);

  const finalCol = startCol + colMoves; // Right = column increases
  const finalRow = startRow - rowMoves; // Up = row number DECREASES (1 is at top)
  const startCoord = `${cols[startCol]}${startRow}`;
  const finalCoord = `${cols[finalCol]}${finalRow}`;

  return {
    prompt: formatQuestion(t.battlelearn.questions.multiMove, {
      start: startCoord,
      right: colMoves,
      up: rowMoves,
    }),
    correctAnswer: finalCoord,
  };
}

function generateFleetMultiplyQuestion(
  level: number,
  rng: RngFunction,
  curriculumItems: readonly BattleLearnCurriculumItem[],
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  // A multiplication game asks its own factors in words too.
  const stage = findBattleLearnMultiplicationFactStage(curriculumItems, level);
  const ships = randomInt(stage?.minFactor ?? 3, stage?.maxFactor ?? 6, rng);
  const cannons = randomInt(stage?.minFactor ?? 4, stage?.maxFactor ?? 8, rng);
  return {
    prompt: formatQuestion(t.battlelearn.questions.fleetMultiply, { ships, cannons }),
    correctAnswer: ships * cannons,
  };
}

function generateMultiplicationFactQuestion(
  level: number,
  rng: RngFunction,
  curriculumItems: readonly BattleLearnCurriculumItem[],
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const stage = getBattleLearnMultiplicationFactStage(curriculumItems, level);
  const span = stage.maxFactor - stage.minFactor + 1;
  const a = Math.floor(rng() * span) + stage.minFactor;
  const b = Math.floor(rng() * span) + stage.minFactor;
  return {
    prompt: formatQuestion(t.battlelearn.questions.multiplicationFact, { a, b }),
    correctAnswer: a * b,
  };
}

function generateFormationCount(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const row1 = Math.floor(rng() * 5) + 3;
  const row2 = Math.floor(rng() * 5) + 3;
  const row3 = Math.floor(rng() * 5) + 3;
  return {
    prompt: formatQuestion(t.battlelearn.questions.formationCount, { row1, row2, row3 }),
    correctAnswer: row1 + row2 + row3,
  };
}

// Advanced Profile Question Generators (Level 11+)

function generateVectorAddition(
  _level: number,
  rng: RngFunction,
): { prompt: string; correctAnswer: number } {
  const t = getTranslations();
  const right1 = Math.floor(rng() * 3) + 1;
  const up1 = Math.floor(rng() * 3) + 1;
  const right2 = Math.floor(rng() * 3) + 1;
  const up2 = Math.floor(rng() * 3) + 1;
  const totalMoves = right1 + up1 + right2 + up2;

  return {
    prompt: formatQuestion(t.battlelearn.questions.vectorAdd, {
      right1,
      up1,
      right2,
      up2,
    }),
    correctAnswer: totalMoves,
  };
}

/**
 * Generate numeric options for a problem
 */
function generateOptions(correct: number, count: number, rng: RngFunction): string[] {
  const options = [String(correct)];
  const attempts = new Set<number>([correct]);

  while (options.length < count && attempts.size < count * 3) {
    const offset = Math.floor(rng() * 10) - 5; // -5 to 4
    const wrong = correct + offset;
    if (wrong > 0 && !attempts.has(wrong)) {
      attempts.add(wrong);
      options.push(String(wrong));
    }
  }

  // Fill remaining with random numbers if needed
  while (options.length < count) {
    const wrong = Math.floor(rng() * (correct * 2 + 10)) + 1;
    if (!options.includes(String(wrong))) {
      options.push(String(wrong));
    }
  }

  return options;
}

/**
 * Generate coordinate options for navigation problems
 */
function generateCoordinateOptions(correct: string, gridSize: number, rng: RngFunction): string[] {
  const cols = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  const options = [correct];
  const attempts = new Set<string>([correct]);

  while (options.length < 4 && attempts.size < gridSize * gridSize) {
    const col = cols[Math.floor(rng() * Math.min(gridSize, cols.length))];
    const row = Math.floor(rng() * gridSize) + 1;
    const option = `${col}${row}`;
    if (!attempts.has(option)) {
      attempts.add(option);
      options.push(option);
    }
  }

  return options;
}

/**
 * Shuffle options and place correct answer at specified index
 */
function shuffleOptionsWithCorrect(
  options: string[],
  correct: number | string,
  correctIndex: number,
  rng: RngFunction,
): string[] {
  const shuffled = shuffle([...options], rng);

  // Find and move correct answer to desired index
  const correctStr = String(correct);
  const currentCorrectIndex = shuffled.indexOf(correctStr);
  if (currentCorrectIndex !== -1 && currentCorrectIndex !== correctIndex) {
    [shuffled[currentCorrectIndex], shuffled[correctIndex]] = [
      shuffled[correctIndex]!,
      shuffled[currentCorrectIndex]!,
    ];
  }

  return shuffled;
}

/** A question with its answers in the order they stand on the pier. */
export function layQuestion(
  { prompt, shipsToCount, correctAnswer }: GeneratedBattleLearnQuestion,
  gridSize: number,
  rng: RngFunction,
): BattleLearnQuestion {
  const options = generateBattleLearnOptions(correctAnswer, gridSize, rng);
  const correctIndex = Math.floor(rng() * options.length);
  return {
    prompt,
    shipsToCount,
    options: shuffleOptionsWithCorrect(options, correctAnswer, correctIndex, rng),
    correctIndex,
  };
}

/** What the learner's memory calls a question: "How many ships?" is asked in the same words for every count. */
export const questionName = ({
  prompt,
  shipsToCount,
}: Pick<BattleLearnQuestion, 'prompt' | 'shipsToCount'>): string =>
  shipsToCount === undefined ? prompt : `${prompt} ${shipsToCount}`;

/** The board as it is with another question, never the one just answered. */
export function generateBattleLearnQuestion(
  currentProblem: BattleLearnProblem,
  level: number,
  rng: RngFunction = Math.random,
  contentPackId: string = MATH_BATTLELEARN_PACK.id,
  rested: Rested = nothingMet(),
): BattleLearnProblem {
  const gridSize = currentProblem.gridSize;
  const curriculumItems = getPackItems<BattleLearnCurriculumItem>(contentPackId);
  rested.note(questionName(currentProblem.question));
  const question = dealQuestion(curriculumItems, 'followup', level, rng, gridSize, rested);
  // The uid stays, so the view keeps its board.
  return {
    ...currentProblem,
    question: layQuestion(question, gridSize, rng),
  };
}

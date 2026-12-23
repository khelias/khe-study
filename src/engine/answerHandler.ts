/**
 * Answer Handler Engine
 *
 * Pure business logic for processing game answers.
 * This module handles the core logic of what happens when a player answers correctly or incorrectly.
 * UI concerns (notifications, animations) are handled by the calling code.
 */

import { GATE_POINTS } from './shapeDash';
import { isSnakeGameType, resolveMathSnakeAnswer } from './mathSnake';
import type { FactStats } from '../learner/types';
import type { Problem, RngFunction } from '../types/game';

export interface AnswerResult {
  shouldIncrementScore: boolean;
  updatedProblem: Problem | null;
  points: number;
}

export interface AnswerHandlerContext {
  isCorrect: boolean;
  problem: Problem;
  gameType: string;
  currentStreak: number;
  rng: RngFunction;
  /** The level the next snake sum is drawn at. */
  level?: number;
  /** Per-fact history of a closed-set skill, for the snake's weak-fact pick. */
  factsKnown?: Readonly<Record<string, FactStats>>;
}

/**
 * Processes an answer for math snake game type: the eat's effect on the board.
 * A right eat grows the snake and lays the next sum; a wrong one takes the
 * eaten apple away and marks the right one. Neither scores.
 */
export function processMathSnakeAnswer(context: AnswerHandlerContext): AnswerResult {
  const { isCorrect, problem, gameType, rng, level = 1, factsKnown } = context;

  if (!isSnakeGameType(gameType) || problem.type !== 'math_snake') {
    throw new Error('processMathSnakeAnswer called for non-snake game');
  }

  return {
    shouldIncrementScore: false,
    updatedProblem: resolveMathSnakeAnswer(problem, isCorrect, level, rng, factsKnown),
    points: 0,
  };
}

/**
 * Processes an answer for standard game types (non-math-snake)
 *
 */
export function processStandardAnswer(context: AnswerHandlerContext): AnswerResult {
  const { isCorrect } = context;
  const points = isCorrect ? 10 : 0;

  if (isCorrect) {
    return {
      shouldIncrementScore: true,
      updatedProblem: null, // Standard games generate new problem after correct answer
      points,
    };
  } else {
    return {
      shouldIncrementScore: false,
      updatedProblem: null,
      points: 0,
    };
  }
}

/**
 * Processes an answer for fact_drill game type.
 *
 * Sprint sessions reward correct answers with points but never penalize the
 * learner — wrong answers reset the in-session streak and that is the entire
 * cost. A timed round has no lives; it is judged when the view's clock stops.
 */
export function processFactDrillAnswer(context: AnswerHandlerContext): AnswerResult {
  const { isCorrect, problem } = context;

  if (problem.type !== 'fact_drill') {
    throw new Error('processFactDrillAnswer called for non-fact-drill problem');
  }

  return {
    shouldIncrementScore: isCorrect,
    updatedProblem: null,
    points: isCorrect ? 1 : 0,
  };
}

/**
 * Processes an answer for word cascade (arcade) game type
 * Points scale with word length (stronger high-score chase).
 */
export function processWordCascadeAnswer(context: AnswerHandlerContext): AnswerResult {
  const { isCorrect, problem } = context;

  if (problem.type !== 'word_cascade') {
    throw new Error('processWordCascadeAnswer called for non-word-cascade game');
  }

  const len = problem.target.length;
  const points = isCorrect ? Math.max(10, len * 15) : 0;

  if (isCorrect) {
    return {
      shouldIncrementScore: true,
      updatedProblem: null,
      points,
    };
  }

  return {
    shouldIncrementScore: false,
    updatedProblem: null,
    points: 0,
  };
}

/** Processes a gate of Kujundite jooks, which earns more than a plain answer. */
export function processShapeDashAnswer(context: AnswerHandlerContext): AnswerResult {
  return { ...processStandardAnswer(context), points: context.isCorrect ? GATE_POINTS : 0 };
}

/**
 * Main answer processing function
 * Determines game type and routes to appropriate handler
 */
export function processAnswer(context: AnswerHandlerContext): AnswerResult {
  const { gameType, problem } = context;

  if (isSnakeGameType(gameType) && problem.type === 'math_snake') {
    return processMathSnakeAnswer(context);
  }

  if (problem.type === 'word_cascade') {
    return processWordCascadeAnswer(context);
  }

  if (problem.type === 'fact_drill') {
    return processFactDrillAnswer(context);
  }

  if (problem.type === 'shape_dash') {
    return processShapeDashAnswer(context);
  }

  return processStandardAnswer(context);
}

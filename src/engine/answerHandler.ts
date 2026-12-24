/**
 * Answer Handler Engine
 *
 * Pure business logic for processing game answers.
 * This module handles the core logic of what happens when a player answers correctly or incorrectly.
 * UI concerns (notifications, animations) are handled by the calling code.
 */

import { GATE_POINTS } from './shapeDash';
import type { Problem, RngFunction } from '../types/game';

export interface AnswerResult {
  shouldIncrementScore: boolean;
  points: number;
}

export interface AnswerHandlerContext {
  isCorrect: boolean;
  problem: Problem;
  gameType: string;
  currentStreak: number;
  rng: RngFunction;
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
      points,
    };
  } else {
    return {
      shouldIncrementScore: false,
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
    points: isCorrect ? 1 : 0,
  };
}

/** What a letter of Sõnakosk's words is worth. */
const LETTER_POINTS = 15;

/** Processes a word of Sõnakosk: the longer the round's words, the more each one brings. */
export function processWordCascadeAnswer(context: AnswerHandlerContext): AnswerResult {
  const { isCorrect, problem } = context;
  if (problem.type !== 'word_cascade') {
    throw new Error('processWordCascadeAnswer called for non-word-cascade game');
  }
  const letters = problem.words.reduce((sum, { word }) => sum + word.length, 0);
  const points = isCorrect ? Math.round((LETTER_POINTS * letters) / problem.words.length) : 0;
  return { ...processStandardAnswer(context), points };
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
  const { problem } = context;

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

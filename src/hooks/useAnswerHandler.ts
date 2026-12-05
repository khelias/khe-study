/**
 * useAnswerHandler Hook
 *
 * Encapsulates answer handling logic for games.
 * Coordinates between engine logic and UI state updates.
 */

import { useCallback } from 'react';
import { useGameStore } from '../stores/gameStore';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { useGameEngine } from './useGameEngine';
import { processAnswer } from '../engine/answerHandler';
import { isSnakeGameType } from '../engine/mathSnake';
import { LEGACY_GAME_SKILL_IDS } from '../learner';
import { isClosedSetSkill } from '../learner/skillClassification';
import { GAME_CONFIG } from '../games/data';
import { generateBattleLearnQuestion } from '../games/battlelearn/questions';
import { gameRegistry } from '../games/registry';
import { useRoundFlow } from './useRoundFlow';
import { playMoment } from '../engine/audio';
import type { FactStats } from '../learner/types';
import type { Problem } from '../types/game';

/** A run of right answers from this length on shows its line at the stage's top edge. */
export const STREAK_LINE_FROM = 3;

/**
 * Canonical per-fact identifier for closed-set skills. Returns undefined for
 * problems that don't map cleanly onto a single fact (e.g. memory_math pair
 * games, open-set vocabulary problems).
 */
export function resolveFactKey(
  problem: Problem,
  gameId: string = problem.type,
): string | undefined {
  // A mechanic with several bindings (the snake) registers each under its own id.
  const entryKey = gameRegistry.get(gameId)?.factKey?.(problem);
  if (entryKey !== undefined) return entryKey;
  if (problem.type === 'fact_drill') {
    return `${problem.factorA}${problem.opSymbol}${problem.factorB}`;
  }
  return undefined;
}

/**
 * The per-fact history of a closed-set skill, which the snake's sums are drawn
 * from through `pickWeakestFact`; open-set skills have none.
 */
const snakeFactsKnown = (gameType: string): Readonly<Record<string, FactStats>> | undefined => {
  if (!isSnakeGameType(gameType)) return undefined;
  const skillId = LEGACY_GAME_SKILL_IDS[gameType]?.[0];
  if (!skillId || !isClosedSetSkill(skillId)) return undefined;
  return useGameStore.getState().activeLearnerProfile.skillMastery[skillId]?.factsKnown;
};

export interface AnswerOptions {
  /**
   * The call confirms a won game (BattleLearn's sunk fleet) instead of
   * answering a question: it reaches the round's goal, but no attempt, streak
   * or answer stats are recorded.
   */
  confirmsGameWin?: boolean;
  /**
   * The right answer the view showed after a wrong pick: tapping it finishes
   * the task toward the goal, but it is no attempt, so the fact is not counted
   * as known and no streak grows.
   */
  revealed?: boolean;
  /**
   * The problem the answer is about, when it is not the one the session holds
   * yet: the snake's tick eats on a board it has not stored.
   */
  problem?: Problem;
}

export interface UseAnswerHandlerResult {
  handleAnswer: (isCorrect: boolean, options?: AnswerOptions) => void;
}

export function useAnswerHandler(): UseAnswerHandlerResult {
  const { getRng, generateUniqueProblemForGame } = useGameEngine();
  const { finishRound, failTask } = useRoundFlow();

  // Global state
  const getLevelForGame = useGameStore((state) => state.getLevelForGame);
  const recordAnswer = useGameStore((state) => state.recordAnswer);
  const updateStats = useGameStore((state) => state.updateStats);
  const recordSkillAttempt = useGameStore((state) => state.recordSkillAttempt);
  const updateHighScore = useGameStore((state) => state.updateHighScore);

  // Session state
  const gameType = usePlaySessionStore((state) => state.gameType);
  const sessionProblem = usePlaySessionStore((state) => state.problem);
  const problemStartedAt = usePlaySessionStore((state) => state.problemStartedAt);
  const currentStreak = usePlaySessionStore((state) => state.currentStreak);
  const adaptiveDifficulty = usePlaySessionStore((state) => state.adaptiveDifficulty);

  // Session actions
  const setProblem = usePlaySessionStore((state) => state.setProblem);
  const addScore = usePlaySessionStore((state) => state.addScore);
  const updateAdaptiveDifficulty = usePlaySessionStore((state) => state.updateAdaptiveDifficulty);
  const submitAnswer = usePlaySessionStore((state) => state.submitAnswer);
  const score = usePlaySessionStore((state) => state.score);
  const recordSnakeFact = usePlaySessionStore((state) => state.recordSnakeFact);
  const trackSnakeLength = usePlaySessionStore((state) => state.trackSnakeLength);
  const trackSnakeStreak = usePlaySessionStore((state) => state.trackSnakeStreak);
  const recordRoundAnswer = usePlaySessionStore((state) => state.recordRoundAnswer);
  const noteRoundAchievements = usePlaySessionStore((state) => state.noteRoundAchievements);

  const handleAnswer = useCallback(
    (isCorrect: boolean, options?: AnswerOptions) => {
      const problem = options?.problem ?? sessionProblem;
      if (!gameType || !problem) return;
      // A round that has ended takes no more answers while its end screen comes up.
      if (usePlaySessionStore.getState().round?.status !== 'playing') return;

      const answerStartTime = Date.now();
      const points = isCorrect ? 10 : 0;
      const confirmsGameWin = options?.confirmsGameWin ?? false;
      const isAttempt = !confirmsGameWin && !(options?.revealed ?? false);

      // Response time from `problemStartedAt` (set when the current problem
      // was placed in session-state); 0 if missing, which the session store
      // treats as no measurement. The learner store caps the upper bound
      // (idle tabs etc.) for skill stats.
      const responseMs = problemStartedAt ? answerStartTime - problemStartedAt : 0;
      if (isAttempt) {
        updateAdaptiveDifficulty(isCorrect, responseMs);

        // Per-skill rolling stats + per-fact mastery for closed-set skills.
        const factKey = resolveFactKey(problem, gameType);
        recordSkillAttempt(gameType, isCorrect, responseMs, factKey);

        submitAnswer(isCorrect);
      }
      const newStreak = !isAttempt ? currentStreak : isCorrect ? currentStreak + 1 : 0;

      // Snake-family session tracking: per-fact history + session streak. The
      // sum is read before processAnswer lays the next one.
      if (isAttempt && isSnakeGameType(gameType) && problem.type === 'math_snake') {
        recordSnakeFact(problem.math.equation, isCorrect);
        trackSnakeStreak(newStreak);
      }

      const { newAchievements } = isAttempt
        ? recordAnswer(isCorrect, points)
        : { newAchievements: [] };
      noteRoundAchievements(newAchievements);

      const rng = getRng();
      const result = processAnswer({
        isCorrect,
        problem,
        gameType,
        currentStreak: newStreak,
        rng,
        level: getLevelForGame(gameType),
        factsKnown: snakeFactsKnown(gameType),
      });

      // A wrong answer costs a life (none in a timed round) through failTask,
      // which also ends the round and restarts the task.
      const round = recordRoundAnswer(isCorrect, { confirmsWin: confirmsGameWin });
      const roundOver = round !== null && round.status !== 'playing';

      const entry = gameRegistry.get(gameType);
      const sessionMode = GAME_CONFIG[gameType]?.sessionMode ?? 'single';
      const currentLevel = getLevelForGame(gameType);

      if (isCorrect) {
        if (isAttempt && newStreak >= STREAK_LINE_FROM && !roundOver) {
          playMoment('streak', useGameStore.getState().soundEnabled);
        }

        if (result.shouldIncrementScore) {
          addScore(result.points);
          updateHighScore(gameType, score + result.points);
        }

        // The snake's eat already changed its board (growth, the next sum).
        if (result.updatedProblem) setProblem(result.updatedProblem);

        // Continuous-session games keep their own current problem and pick the
        // next one in-view, so the handler must not push a fresh one in.
        if (
          !roundOver &&
          !result.updatedProblem &&
          !isSnakeGameType(gameType) &&
          sessionMode !== 'continuous'
        ) {
          setTimeout(() => {
            // BattleLearn keeps its board: the next question goes on the board as it
            // is now, with the shots fired since this answer.
            if (problem.type === 'battlelearn') {
              const board = usePlaySessionStore.getState().problem;
              if (board?.type === 'battlelearn' && !board.gameWon) {
                const contentPackId = entry?.contentPackId;
                setProblem(
                  generateBattleLearnQuestion(board, currentLevel, getRng(), contentPackId),
                );
              }
            } else {
              const newProblem = generateUniqueProblemForGame(
                gameType,
                currentLevel,
                adaptiveDifficulty,
              );
              if (newProblem) setProblem(newProblem);
            }
          }, 600);
        }

        // Track max snake length for any snake-family game. Both the global
        // stats (all-time record) and the session stats (shown in the round's
        // summary) are updated from the same source of truth.
        if (
          isSnakeGameType(gameType) &&
          result.updatedProblem &&
          result.updatedProblem.type === 'math_snake'
        ) {
          const currentSnakeLength = result.updatedProblem.snake.length;
          trackSnakeLength(currentSnakeLength);
          updateStats((stats) => ({
            ...stats,
            maxSnakeLength: Math.max(stats.maxSnakeLength || 0, currentSnakeLength),
          }));
        }
      } else {
        // A wrong eat takes the apple off the board and marks the right one.
        if (result.updatedProblem) setProblem(result.updatedProblem);
        failTask();
      }

      // Achievements wait for the round's end screen (board 3A frame 6).
      if (isCorrect && round && roundOver) finishRound(round);
    },
    [
      gameType,
      sessionProblem,
      problemStartedAt,
      currentStreak,
      adaptiveDifficulty,
      recordAnswer,
      recordSkillAttempt,
      updateStats,
      setProblem,
      addScore,
      updateAdaptiveDifficulty,
      submitAnswer,
      recordRoundAnswer,
      noteRoundAchievements,
      finishRound,
      failTask,
      getLevelForGame,
      getRng,
      generateUniqueProblemForGame,
      score,
      updateHighScore,
      recordSnakeFact,
      trackSnakeLength,
      trackSnakeStreak,
    ],
  );

  return { handleAnswer };
}

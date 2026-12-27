/**
 * useAnswerHandler Hook
 *
 * Encapsulates answer handling logic for games.
 * Coordinates between engine logic and UI state updates.
 */

import { useCallback } from 'react';
import { useGameStore } from '../stores/gameStore';
import { dealNextOn } from '../stores/dealing';
import { usePlaySessionStore } from '../stores/playSessionStore';
import type { useGameEngine } from './useGameEngine';
import { processAnswer } from '../engine/answerHandler';
import { GAME_CONFIG } from '../games/data';
import { gameRegistry } from '../games/registry';
import { COUNTS_AS_ROUND } from '../engine/climb';
import { countAsRound, useRoundFlow } from './useRoundFlow';
import { playMoment } from '../engine/audio';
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
  /** Which of the round's tasks was answered, for a game that holds them all in one problem and sums them up at its end. */
  asked?: { fact?: string };
  /** Which of the problem's `itemsOf` this answers, when it has several and `asked` does not say. */
  item?: string;
  /** What the child has met of them, where no single one was right or wrong. */
  met?: string[];
}

/** The item an answer is about, and whether it was asked only now: in a round that lies in one problem. */
function answeredItem(
  gameType: string,
  problem: Problem,
  options: AnswerOptions | undefined,
): { item: string; askedNow: boolean } | null {
  const items = gameRegistry.get(gameType)?.itemsOf?.(problem) ?? [];
  if (items.length === 1) return { item: items[0]!, askedNow: false };
  const item = items.length > 0 ? options?.item : undefined;
  return item === undefined ? null : { item, askedNow: true };
}

export interface UseAnswerHandlerResult {
  handleAnswer: (isCorrect: boolean, options?: AnswerOptions) => void;
}

/**
 * With the engine that dealt the first problem: another one would start the same series of random
 * numbers again and could give the next problem the uid of the first.
 */
export function useAnswerHandler({
  getRng,
  generateProblemForGame,
  dealEndlessTask,
}: ReturnType<typeof useGameEngine>): UseAnswerHandlerResult {
  const { finishRound, failTask } = useRoundFlow();

  // Global state
  const getLevelForGame = useGameStore((state) => state.getLevelForGame);
  const recordAnswer = useGameStore((state) => state.recordAnswer);
  const recordSkillAttempt = useGameStore((state) => state.recordSkillAttempt);
  const noteAsked = useGameStore((state) => state.noteAsked);
  const noteAnswer = useGameStore((state) => state.noteAnswer);
  const updateHighScore = useGameStore((state) => state.updateHighScore);

  // Session state
  const gameType = usePlaySessionStore((state) => state.gameType);
  const sessionProblem = usePlaySessionStore((state) => state.problem);
  const problemStartedAt = usePlaySessionStore((state) => state.problemStartedAt);
  const currentStreak = usePlaySessionStore((state) => state.currentStreak);

  // Session actions
  const setProblem = usePlaySessionStore((state) => state.setProblem);
  const addScore = usePlaySessionStore((state) => state.addScore);
  const submitAnswer = usePlaySessionStore((state) => state.submitAnswer);
  const recordRoundAnswer = usePlaySessionStore((state) => state.recordRoundAnswer);
  const noteRoundAchievements = usePlaySessionStore((state) => state.noteRoundAchievements);

  const handleAnswer = useCallback(
    (isCorrect: boolean, options?: AnswerOptions) => {
      const problem = sessionProblem;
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
        // Per-skill rolling stats + per-fact mastery for closed-set skills.
        const factKey = options?.asked ? options.asked.fact : resolveFactKey(problem, gameType);
        recordSkillAttempt(gameType, isCorrect, responseMs, factKey);
        submitAnswer(isCorrect);
      }
      const answered = answeredItem(gameType, problem, options);
      if (options?.met) noteAsked(gameType, options.met);
      if (answered) {
        const { item, askedNow } = answered;
        noteAnswer(gameType, item, isAttempt ? isCorrect : null, askedNow);
      }
      const newStreak = !isAttempt ? currentStreak : isCorrect ? currentStreak + 1 : 0;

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
      });

      // A wrong answer costs a life (none in a timed round) through failTask,
      // which also ends the round and restarts the task.
      const round = recordRoundAnswer(isCorrect, { confirmsWin: confirmsGameWin });
      const roundOver = round !== null && round.status !== 'playing';
      const { climb, climbOn } = usePlaySessionStore.getState();
      if (isAttempt) climbOn(isCorrect);
      if (climb && isAttempt && isCorrect && climb.right + 1 === COUNTS_AS_ROUND) countAsRound();

      const entry = gameRegistry.get(gameType);
      const sessionMode = GAME_CONFIG[gameType]?.sessionMode ?? 'single';
      const currentLevel = getLevelForGame(gameType);

      if (isCorrect) {
        if (isAttempt && newStreak >= STREAK_LINE_FROM && !roundOver) {
          playMoment('streak', useGameStore.getState().soundEnabled);
        }

        if (result.shouldIncrementScore) {
          addScore(result.points);
          updateHighScore(gameType, usePlaySessionStore.getState().score);
        }

        // Continuous-session games keep their own current problem and pick the
        // next one in-view, so the handler must not push a fresh one in.
        if (climb && sessionMode !== 'continuous') {
          const held = usePlaySessionStore.getState().problem;
          const longer = held && dealEndlessTask(held, gameType);
          if (longer) setProblem(longer);
        } else if (!roundOver && sessionMode !== 'continuous') {
          setTimeout(() => {
            // The child left meanwhile, and may already be at another task.
            if (usePlaySessionStore.getState().problem?.uid !== problem.uid) return;
            if (entry?.nextProblem) {
              const held = usePlaySessionStore.getState().problem;
              if (held?.type !== problem.type) return;
              const next = dealNextOn(held, gameType, getRng());
              if (next) setProblem(next);
              return;
            }
            const newProblem = generateProblemForGame(gameType, currentLevel);
            if (newProblem) setProblem(newProblem);
          }, 600);
        }
      } else {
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
      recordAnswer,
      recordSkillAttempt,
      noteAsked,
      noteAnswer,
      setProblem,
      addScore,
      submitAnswer,
      recordRoundAnswer,
      noteRoundAchievements,
      finishRound,
      failTask,
      getLevelForGame,
      getRng,
      generateProblemForGame,
      dealEndlessTask,
      updateHighScore,
    ],
  );

  return { handleAnswer };
}

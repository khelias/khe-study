import { create } from 'zustand';
import {
  createAdaptiveDifficulty,
  updateAdaptiveDifficulty as updateDifficulty,
} from '../engine/adaptiveDifficulty';
import * as rounds from '../engine/round';
import type { RoundState } from '../engine/round';
import { createRng } from '../engine/rng';
import { getMechanicIdForGame } from '../games/data';
import { gameRegistry } from '../games/registry';
import { getLocale } from '../i18n';
import type { AchievementUnlock } from '../types/achievement';
import type { Problem } from '../types/game';
import type { Notification, NotificationInput } from '../types/notification';
import { useGameStore } from './gameStore';

type GameState = 'menu' | 'playing' | 'round_over';

/**
 * What a finished round earned, for its end screen; whether it reached its
 * goal, and its answers, stay on `round`.
 */
export interface RoundResult {
  starsEarned: number;
  /** The level the round was played at. */
  level: number;
  leveledUp: boolean;
  highestLevel: number;
  /** Rounds reached toward the next level, after this one. */
  roundsReached: number;
  achievements: AchievementUnlock[];
  /** A path round that reached its goal: its sticker, and the streak when it finished the day. */
  path: { stickerId: string; dayStreak: number | null } | null;
}

interface AdaptiveDifficulty {
  recentAccuracy: boolean[];
  averageResponseTime: number[];
  consecutiveCorrect: number;
  consecutiveWrong: number;
  difficultyMultiplier: number;
  levelAdjustment: number;
}

/**
 * Session-scoped metrics for the snake family, rebuilt on every startGame.
 * Drives the end-of-session summary (max length, accuracy, hardest facts).
 * Weak facts surface in the summary so the kid sees what to practice next.
 */
export interface SnakeSessionStats {
  factsAttempted: number;
  factsCorrect: number;
  maxStreak: number;
  maxSnakeLength: number;
  /** Equation string → attempts + correct count for this session. */
  factHistory: Record<string, { attempts: number; correct: number }>;
}

const emptySnakeSessionStats = (): SnakeSessionStats => ({
  factsAttempted: 0,
  factsCorrect: 0,
  maxStreak: 0,
  maxSnakeLength: 0,
  factHistory: {},
});

/**
 * What a view keeps for when the child is back: `round` is where a game that plays its whole round in
 * one problem is, the others are about the task on the stage.
 */
type KeptSlot = 'round' | 'task' | 'marks' | 'gone';
interface Kept {
  /** What it is about, compared by identity; about anything else it says nothing. */
  on: unknown;
  state: unknown;
}

const heldByRound = (state: PlaySessionStore) => ({
  problem: state.problem,
  score: state.score,
  currentStreak: state.currentStreak,
  bestStreak: state.bestStreak,
  adaptiveDifficulty: state.adaptiveDifficulty,
  round: state.round,
  roundAchievements: state.roundAchievements,
  snakeSessionStats: state.snakeSessionStats,
  kept: state.kept,
});

/** A round the child left before its end. */
interface LeftRound {
  /** How long it had been played. */
  playedMs: number;
  held: ReturnType<typeof heldByRound>;
}

/** The game and its variant, whose round it is, at which level and in which language: another of these is another round. */
const roundKeyOf = (gameType: string): string => {
  const { activeLearnerId, activeLearnerProfile, getLevelForGame } = useGameStore.getState();
  const { variant } =
    activeLearnerProfile.mechanicPreference?.[getMechanicIdForGame(gameType)] ?? {};
  return [gameType, variant, activeLearnerId, getLevelForGame(gameType), getLocale()].join(':');
};

export interface PlaySessionStore {
  // State
  gameState: GameState;
  gameType: string | null;
  problem: Problem | null;
  score: number;
  currentStreak: number;
  /** Longest run of right answers in this round. */
  bestStreak: number;
  adaptiveDifficulty: AdaptiveDifficulty;
  /** The round being played (ADR 0005 point 1). */
  round: RoundState | null;
  /** Set when a round ends; its end screen reads it. */
  roundResult: RoundResult | null;
  /** Achievements this round's answers unlocked, for its end screen. */
  roundAchievements: AchievementUnlock[];
  snakeSessionStats: SnakeSessionStats;

  // New unified notification system
  notifications: Notification[];

  gameStartTime: number | null;
  /** How long the round had been played before the child left it and came back. */
  playedBeforeMs: number;
  /** Set whenever a new question is shown; used to measure per-answer response time. */
  problemStartedAt: number | null;
  /** Set by route when entering a game for the first time (stats.gamesByType was 0); GameScreen auto-shows description then clears this */
  autoShowGameDescription: boolean;
  /** The first move of a game new to the child is being shown, until it touches the game. */
  firstMove: boolean;
  /** A paid hint is offered over the game, which waits. */
  hintOpen: boolean;
  /** The slot of today's path this round was started from, else null. */
  pathSlot: number | null;
  /** The question on the stage is answered right, and the next one is on its way. */
  taskDone: boolean;
  /** What the views keep for when the child is back. */
  kept: Readonly<Partial<Record<KeptSlot, Kept>>>;
  /** Where the round being played is kept when it is left; set as it starts, since its end may raise the level. */
  roundKey: string | null;
  /** Rounds left before their end, by `roundKey`, until the app is closed. */
  leftRounds: Readonly<Record<string, LeftRound>>;

  // Actions
  /** Goes on with the round left before its end, if there is one; says whether it did. */
  startGame: (
    gameType: string,
    options?: {
      autoShowGameDescription?: boolean;
      firstMove?: boolean;
      pathSlot?: number | null;
    },
  ) => boolean;
  endFirstMove: () => void;
  setHintOpen: (open: boolean) => void;
  /** Keeps a view's state for `keptOf`, should the child leave the round and come back. */
  keep: (slot: KeptSlot, on: unknown, state: unknown) => void;
  /**
   * The next round of the same game: lives full, a new task, the score from 0;
   * `pathSlot` when it is the path's next round.
   */
  startNextRound: (pathSlot?: number | null) => void;
  setAutoShowGameDescription: (value: boolean) => void;
  setProblem: (problem: Problem | null) => void;
  /** For a question shown later than its problem, e.g. BattleLearn's question modal. */
  restartProblemTimer: () => void;
  submitAnswer: (isCorrect: boolean) => void;
  /** Counts an answer toward the round's goal; returns the round after it. */
  recordRoundAnswer: (isCorrect: boolean, options?: { confirmsWin?: boolean }) => RoundState | null;
  /** A wrong answer or a game's own failure; returns the round after it. */
  loseRoundLife: () => RoundState | null;
  /** A life back, up to three; returns the round after it. */
  gainRoundLife: () => RoundState | null;
  /** The clock of a timed round stopped; returns the judged round. */
  finishTimedRound: () => RoundState | null;
  endRound: (result: RoundResult) => void;
  noteRoundAchievements: (unlocks: AchievementUnlock[]) => void;
  returnToMenu: () => void;

  // Notification actions
  addNotification: (notification: NotificationInput) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;

  updateAdaptiveDifficulty: (isCorrect: boolean, responseTime?: number) => void;
  setScore: (score: number) => void;
  addScore: (points: number) => void;
  resetSessionState: () => void;
  recordSnakeFact: (equation: string, isCorrect: boolean) => void;
  trackSnakeLength: (length: number) => void;
  trackSnakeStreak: (streak: number) => void;
}

const initialState = {
  gameState: 'menu' as GameState,
  gameType: null,
  problem: null,
  score: 0,
  currentStreak: 0,
  bestStreak: 0,
  adaptiveDifficulty: createAdaptiveDifficulty(),
  round: null as RoundState | null,
  roundResult: null as RoundResult | null,
  roundAchievements: [] as AchievementUnlock[],
  snakeSessionStats: emptySnakeSessionStats(),

  // Notifications
  notifications: [] as Notification[],

  gameStartTime: null,
  playedBeforeMs: 0,
  problemStartedAt: null,
  autoShowGameDescription: false,
  firstMove: false,
  hintOpen: false,
  pathSlot: null as number | null,
  taskDone: false,
  kept: {} as PlaySessionStore['kept'],
  roundKey: null as string | null,
  leftRounds: {} as Readonly<Record<string, LeftRound>>,
};

/** Everything a new round starts from; an unregistered game has no round. */
const freshRound = (gameType: string) => {
  const spec = gameRegistry.get(gameType)?.round;
  return {
    gameState: 'playing' as GameState,
    problem: null, // A new problem gets generated
    score: 0,
    notifications: [] as Notification[],
    currentStreak: 0,
    bestStreak: 0,
    gameStartTime: Date.now(),
    playedBeforeMs: 0,
    round: spec ? rounds.createRound(spec) : null,
    roundResult: null,
    roundAchievements: [] as AchievementUnlock[],
    snakeSessionStats: emptySnakeSessionStats(),
    taskDone: false,
    kept: {},
    roundKey: roundKeyOf(gameType),
  };
};

const withLeft = (
  { leftRounds, roundKey }: PlaySessionStore,
  left: LeftRound | null,
): PlaySessionStore['leftRounds'] => {
  if (roundKey === null) return leftRounds;
  const { [roundKey]: _before, ...others } = leftRounds;
  return left ? { ...others, [roundKey]: left } : others;
};

/** The round to go on with later, or null when nothing in it is worth keeping or it cannot go on. */
const leaveRound = (state: PlaySessionStore): LeftRound | null => {
  const { gameType, round, problem, taskDone, kept, gameStartTime, playedBeforeMs } = state;
  if (!gameType || !round || round.status !== 'playing' || !problem) return null;
  const viewKept = kept.round?.on === problem.uid;
  // A round of one answer has none until its end, so there what the view kept says it is begun.
  const begun = round.answered > 0 || round.lostLife || (round.spec.size === 1 && viewKept);
  if (rounds.isTimedRound(round.spec) || !begun) return null;
  const entry = gameRegistry.get(gameType);
  // A game that plays its whole round in one problem goes on only from what its view kept.
  const oneProblem = entry?.nextProblem !== undefined && round.spec.size > 1;
  if (oneProblem && !viewKept) return null;
  const next = (): Problem | null =>
    entry?.nextProblem
      ? (entry.nextProblem(problem, {
          level: useGameStore.getState().getLevelForGame(gameType),
          rng: createRng(Date.now()),
          contentPackId: entry.contentPackId,
        }) ?? problem)
      : null;
  const task = taskDone ? next() : problem;
  return {
    playedMs: playedBeforeMs + (gameStartTime ? Date.now() - gameStartTime : 0),
    held: { ...heldByRound(state), problem: task && (entry?.waitingProblem?.(task) ?? task) },
  };
};

export const usePlaySessionStore = create<PlaySessionStore>((set, get) => {
  /** Applies a pure round rule to the round being played and returns the result. */
  const updateRound = (rule: (round: RoundState) => RoundState): RoundState | null => {
    const { round } = get();
    if (!round) return null;
    const next = rule(round);
    set({ round: next });
    return next;
  };

  return {
    ...initialState,

    // Actions
    startGame: (gameType, options) => {
      const left = get().leftRounds[roundKeyOf(gameType)];
      const now = Date.now();
      set({
        ...freshRound(gameType),
        gameType,
        adaptiveDifficulty: createAdaptiveDifficulty(),
        autoShowGameDescription: options?.autoShowGameDescription ?? false,
        firstMove: options?.firstMove ?? false,
        pathSlot: options?.pathSlot ?? null,
        problemStartedAt: now,
        ...(left && { ...left.held, playedBeforeMs: left.playedMs }),
      });
      return left !== undefined;
    },

    endFirstMove: () => {
      set({ firstMove: false });
    },

    setHintOpen: (open) => {
      set({ hintOpen: open });
    },

    keep: (slot, on, state) => {
      if (get().round) set({ kept: { ...get().kept, [slot]: { on, state } } });
    },

    startNextRound: (pathSlot) => {
      const { gameType } = get();
      // Without a slot (a level change, the drill's restart) the round keeps its own.
      if (gameType)
        set({
          ...freshRound(gameType),
          leftRounds: withLeft(get(), null),
          pathSlot: pathSlot === undefined ? get().pathSlot : pathSlot,
        });
    },

    setAutoShowGameDescription: (value: boolean) => {
      set({ autoShowGameDescription: value });
    },

    setProblem: (problem: Problem | null) => {
      if (problem) {
        const gameType = get().gameType;
        const entry = gameType ? gameRegistry.get(gameType) : undefined;
        const clonedProblem: Problem = entry?.cloneProblem?.(problem) ?? { ...problem };
        const questionKey = (p: Problem) => entry?.questionKey?.(p) ?? null;

        const prev = get().problem;
        const isSameQuestion =
          prev != null &&
          prev.uid === clonedProblem.uid &&
          questionKey(prev) === questionKey(clonedProblem);
        set({
          problem: clonedProblem,
          taskDone: isSameQuestion && get().taskDone,
          problemStartedAt: isSameQuestion ? get().problemStartedAt : Date.now(),
        });
      } else {
        set({ problem: null, problemStartedAt: null, taskDone: false });
      }
    },

    restartProblemTimer: () => {
      if (get().problem) set({ problemStartedAt: Date.now() });
    },

    submitAnswer: (isCorrect: boolean) => {
      const state = get();
      const newStreak = isCorrect ? state.currentStreak + 1 : 0;

      set({ currentStreak: newStreak, bestStreak: Math.max(state.bestStreak, newStreak) });
    },

    recordRoundAnswer: (isCorrect, options) => {
      if (isCorrect) set({ taskDone: true });
      return updateRound((round) => rounds.recordRoundAnswer(round, isCorrect, options));
    },

    loseRoundLife: () => updateRound(rounds.loseRoundLife),

    gainRoundLife: () => updateRound(rounds.gainRoundLife),

    finishTimedRound: () => updateRound(rounds.finishTimedRound),

    endRound: (result: RoundResult) => {
      set({
        gameState: 'round_over',
        roundResult: result,
        leftRounds: withLeft(get(), null),
      });
    },

    noteRoundAchievements: (unlocks: AchievementUnlock[]) => {
      if (unlocks.length === 0) return;
      set((state) => ({ roundAchievements: [...state.roundAchievements, ...unlocks] }));
    },

    returnToMenu: () => {
      const left = leaveRound(get());
      // A new round without an answer yet takes no place from one left earlier.
      const keepsBefore = !left && get().round?.status === 'playing';
      set({
        leftRounds: keepsBefore ? get().leftRounds : withLeft(get(), left),
        roundKey: null,
        kept: {},
        taskDone: false,
        firstMove: false,
        gameState: 'menu',
        gameType: null,
        problem: null,
        notifications: [],
        round: null,
        roundResult: null,
      });
    },

    updateAdaptiveDifficulty: (isCorrect: boolean, responseTime?: number) => {
      const state = get();
      const updated = updateDifficulty(state.adaptiveDifficulty, isCorrect, responseTime || null);
      set({ adaptiveDifficulty: updated });
    },

    recordSnakeFact: (equation: string, isCorrect: boolean) => {
      set((state) => {
        const prev = state.snakeSessionStats.factHistory[equation] ?? {
          attempts: 0,
          correct: 0,
        };
        return {
          snakeSessionStats: {
            ...state.snakeSessionStats,
            factsAttempted: state.snakeSessionStats.factsAttempted + 1,
            factsCorrect: state.snakeSessionStats.factsCorrect + (isCorrect ? 1 : 0),
            factHistory: {
              ...state.snakeSessionStats.factHistory,
              [equation]: {
                attempts: prev.attempts + 1,
                correct: prev.correct + (isCorrect ? 1 : 0),
              },
            },
          },
        };
      });
    },

    trackSnakeLength: (length: number) => {
      set((state) => {
        if (length <= state.snakeSessionStats.maxSnakeLength) return state;
        return {
          snakeSessionStats: {
            ...state.snakeSessionStats,
            maxSnakeLength: length,
          },
        };
      });
    },

    trackSnakeStreak: (streak: number) => {
      set((state) => {
        if (streak <= state.snakeSessionStats.maxStreak) return state;
        return {
          snakeSessionStats: {
            ...state.snakeSessionStats,
            maxStreak: streak,
          },
        };
      });
    },

    setScore: (score: number) => {
      set({ score });
    },

    addScore: (points: number) => {
      set((state) => ({ score: state.score + points }));
    },

    resetSessionState: () => {
      set(initialState);
    },

    // Notification actions
    addNotification: (notification: NotificationInput) => {
      const createdAt = Date.now();
      const id = `notification-${createdAt}-${Math.random()}`;
      set((state) => ({
        notifications: [...state.notifications, { ...notification, id, createdAt }],
      }));
    },

    removeNotification: (id: string) => {
      set((state) => ({
        notifications: state.notifications.filter((n) => n.id !== id),
      }));
    },

    clearNotifications: () => {
      set({ notifications: [] });
    },
  };
});

/** What a view kept about `on` before the child left the round, or null. */
export const keptOf = <T>(slot: KeptSlot, on: unknown): T | null => {
  const kept = usePlaySessionStore.getState().kept[slot];
  return kept && Object.is(kept.on, on) ? (kept.state as T) : null;
};

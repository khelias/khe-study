import { create } from 'zustand';
import type { Rival } from '../engine/race';
import * as climbs from '../engine/climb';
import type { Climb } from '../engine/climb';
import * as rounds from '../engine/round';
import type { RoundState } from '../engine/round';
import { tellPlayed, type PlayEnd } from '../engine/played';
import { createRng } from '../engine/rng';
import { gameHasLevels, getMechanicIdForGame } from '../games/data';
import { gameRegistry } from '../games/registry';
import { getLocale } from '../i18n';
import { bestOf, type RoundBest, type ShownRecord } from '../meta/records';
import type { SetBrings } from '../meta/guests';
import type { AchievementUnlock } from '../types/achievement';
import type { Problem } from '../types/game';
import type { Notification, NotificationInput } from '../types/notification';
import { dealNextOn } from './dealing';
import { holdLevel, releaseLevel, useGameStore } from './gameStore';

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
  /** A path round that reached its goal, and what the path brings when it was the last. */
  path: { brings: SetBrings | null } | null;
  /** The child's own best in the game, when there is something to say of it. */
  record: ShownRecord | null;
}

/** A round that filled a place on the path while its game goes on, until the child is ready for its end. */
interface HeldEnd {
  round: RoundState;
  result: RoundResult;
}

/** An endless round goes on until its lives are gone. */
const ENDLESS: rounds.RoundSpec = { kind: 'tasks', size: Infinity };

export interface RaceMet {
  rival: Rival;
  next: Rival;
}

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
  round: state.round,
  roundAchievements: state.roundAchievements,
  best: state.best,
  // Not `pathResult`: home has told of it, and may have dealt the next path.
  climb: state.climb,
  kept: state.kept,
});

/** A round the child left before its end. */
interface LeftRound {
  /** How long it had been played. */
  playedMs: number;
  held: ReturnType<typeof heldByRound>;
}

/** The game and its variant, whose round it is, at which level and in which language: another of these is another round. */
const roundKeyOf = (gameType: string, endless: boolean): string => {
  const { activeLearnerId, activeLearnerProfile, getLevelForGame } = useGameStore.getState();
  const { variant } =
    activeLearnerProfile.mechanicPreference?.[getMechanicIdForGame(gameType)] ?? {};
  return [gameType, variant, activeLearnerId, getLevelForGame(gameType), getLocale(), endless].join(
    ':',
  );
};

export interface PlaySessionStore {
  // State
  gameState: GameState;
  gameType: string | null;
  problem: Problem | null;
  score: number;
  currentStreak: number;
  /** The round being played (ADR 0005 point 1). */
  round: RoundState | null;
  heldEnd: HeldEnd | null;
  /** Set when a round ends; its end screen reads it. */
  roundResult: RoundResult | null;
  /** Achievements this round's answers unlocked, for its end screen. */
  roundAchievements: AchievementUnlock[];
  race: RaceMet | null;
  /** The record as the round began and what it has made since, in a game that has one. */
  best: RoundBest | null;
  /** How high the endless game being played is by now; null in a usual round. */
  climb: Climb | null;
  /** The place on the path that an endless game has filled while it goes on. */
  pathResult: RoundResult['path'];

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
  /** What went wrong on the task on the stage, also where it cost no life. */
  misses: number;
  /** The slot of the path this round was started from, else null. */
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
      endless?: boolean;
    },
  ) => boolean;
  /** An answer in an endless game: its points, and how hard the next task is. */
  climbOn: (isRight: boolean) => void;
  notePath: (pathResult: RoundResult['path']) => void;
  endFirstMove: () => void;
  setHintOpen: (open: boolean) => void;
  /** Takes a hint for its price, the first of a round for none; false when the stars do not reach. */
  payForHint: (cost: number) => boolean;
  /** For a miss that costs no life, and so is no answer. */
  noteMiss: () => void;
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
  /** The next task of a round that lies in one problem: timed anew, and nothing has gone wrong on it. */
  startTask: () => void;
  submitAnswer: (isCorrect: boolean) => void;
  /** Counts an answer toward the round's goal; returns the round after it. */
  recordRoundAnswer: (isCorrect: boolean, options?: { confirmsWin?: boolean }) => RoundState | null;
  /** A wrong answer or a game's own failure; returns the round after it. */
  loseRoundLife: () => RoundState | null;
  /** A life back, up to three; returns the round after it. */
  gainRoundLife: () => RoundState | null;
  /** Whom the learner raced in this round of Võidujooks and whom next, for the end screen. */
  noteRace: (race: RaceMet) => void;
  /** The round made this in a game with a record; the learner keeps it when it is the best. */
  noteRecord: (value: number) => void;
  /** A timed round won or lost; returns the round after it. */
  finishTimedRound: (won: boolean) => RoundState | null;
  endRound: (result: RoundResult) => void;
  /**
   * In a game whose rounds go on (`goesOn`): the next one begins on the same problem, so that the view stays.
   * With a `result`, the end of the one just reached is held for `showHeldEnd`.
   */
  renewRound: (result: RoundResult | null) => void;
  /** The end screen of the round that was held; false when there is none. */
  showHeldEnd: () => boolean;
  noteRoundAchievements: (unlocks: AchievementUnlock[]) => void;
  returnToMenu: () => void;
  /** Another level, which begins a new round. */
  changeLevel: (level: number) => void;

  // Notification actions
  addNotification: (notification: NotificationInput) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;

  setScore: (score: number) => void;
  addScore: (points: number) => void;
  resetSessionState: () => void;
}

const initialState = {
  gameState: 'menu' as GameState,
  gameType: null,
  problem: null,
  score: 0,
  currentStreak: 0,
  round: null as RoundState | null,
  heldEnd: null as HeldEnd | null,
  roundResult: null as RoundResult | null,
  roundAchievements: [] as AchievementUnlock[],
  race: null as RaceMet | null,
  best: null as RoundBest | null,
  climb: null as Climb | null,
  pathResult: null as RoundResult['path'],

  // Notifications
  notifications: [] as Notification[],

  gameStartTime: null,
  playedBeforeMs: 0,
  problemStartedAt: null,
  autoShowGameDescription: false,
  firstMove: false,
  hintOpen: false,
  misses: 0,
  pathSlot: null as number | null,
  taskDone: false,
  kept: {} as PlaySessionStore['kept'],
  roundKey: null as string | null,
  leftRounds: {} as Readonly<Record<string, LeftRound>>,
};

/** Everything a new round starts from; an unregistered game has no round. */
const freshRound = (gameType: string, endless: boolean) => {
  const entry = gameRegistry.get(gameType);
  const spec = endless ? ENDLESS : entry?.round;
  const record = endless ? 'climb' : entry?.record;
  const { activeLearnerProfile: learner, getLevelForGame } = useGameStore.getState();
  return {
    gameState: 'playing' as GameState,
    problem: null, // A new problem gets generated
    score: 0,
    notifications: [] as Notification[],
    currentStreak: 0,
    gameStartTime: Date.now(),
    playedBeforeMs: 0,
    round: spec ? rounds.createRound(spec) : null,
    heldEnd: null,
    roundResult: null,
    roundAchievements: [] as AchievementUnlock[],
    race: null,
    best: record ? { before: bestOf(learner, record, gameType), made: null } : null,
    climb: endless ? climbs.startClimb(getLevelForGame(gameType)) : null,
    pathResult: null,
    misses: 0,
    taskDone: false,
    kept: {},
    roundKey: roundKeyOf(gameType, endless),
  };
};

/** Two rounds may fill two places before the child asks for the end: it tells what both have brought. */
const withEarlier = (held: HeldEnd | null, result: RoundResult): RoundResult => ({
  ...result,
  starsEarned: (held?.result.starsEarned ?? 0) + result.starsEarned,
  path: result.path && { brings: result.path.brings ?? held?.result.path?.brings ?? null },
});

const withLeft = (
  { leftRounds, roundKey }: PlaySessionStore,
  left: LeftRound | null,
): PlaySessionStore['leftRounds'] => {
  if (roundKey === null) return leftRounds;
  const { [roundKey]: _before, ...others } = leftRounds;
  return left ? { ...others, [roundKey]: left } : others;
};

/** Whether anything has been done in the round. */
const isBegun = ({ round, problem, kept }: PlaySessionStore): boolean =>
  // A round of one answer has none until its end, so there what the view kept says it is begun.
  !!round &&
  (round.answered > 0 ||
    round.lostLife ||
    round.hinted ||
    (round.spec.size === 1 && !!problem && kept.round?.on === problem.uid));

/** The level as it is told: an endless game and one without levels have 0, not the child's school stage. */
export const toldLevel = (gameType: string, endless: boolean): number =>
  endless || !gameHasLevels(gameType) ? 0 : useGameStore.getState().getLevelForGame(gameType);

/**
 * Tells of the round being played (`played.ts`). A game whose rounds go on tells of its own from its
 * view, and a round that has ended has been told of.
 */
const tell = (state: PlaySessionStore, end: PlayEnd): void => {
  const { gameType, round, climb, gameStartTime } = state;
  if (!gameType || !round || round.status !== 'playing' || round.spec.goesOn) return;
  const level = toldLevel(gameType, climb !== null);
  tellPlayed(gameType, level, gameStartTime ? Date.now() - gameStartTime : 0, end);
};

const tellLeaving = (state: PlaySessionStore): void =>
  // A wrong try that cost no life is something done, though nothing to go on with later.
  tell(state, isBegun(state) || state.misses > 0 ? 'left' : 'looked');

/** The round to go on with later, or null when nothing in it is worth keeping or it cannot go on. */
const leaveRound = (state: PlaySessionStore): LeftRound | null => {
  const { gameType, round, problem, taskDone, kept, gameStartTime, playedBeforeMs } = state;
  if (!gameType || !round || round.status !== 'playing' || !problem) return null;
  const viewKept = kept.round?.on === problem.uid;
  if (rounds.isTimedRound(round.spec) || !isBegun(state)) return null;
  const entry = gameRegistry.get(gameType);
  // A game that plays its whole round in one problem goes on only from what its view kept.
  const oneProblem = entry?.nextProblem !== undefined && round.spec.size > 1;
  if (oneProblem && !viewKept) return null;
  const next = () =>
    entry?.nextProblem ? (dealNextOn(problem, gameType, createRng(Date.now())) ?? problem) : null;
  const task = taskDone ? next() : problem;
  return {
    playedMs: playedBeforeMs + (gameStartTime ? Date.now() - gameStartTime : 0),
    held: { ...heldByRound(state), problem: task },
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
      const endless = options?.endless ?? false;
      holdLevel(gameType);
      const left = get().leftRounds[roundKeyOf(gameType, endless)];
      const now = Date.now();
      set({
        ...freshRound(gameType, endless),
        gameType,
        autoShowGameDescription: options?.autoShowGameDescription ?? false,
        firstMove: options?.firstMove ?? false,
        pathSlot: options?.pathSlot ?? null,
        problemStartedAt: now,
        ...(left && { ...left.held, playedBeforeMs: left.playedMs }),
      });
      if (left) tell(get(), 'resumed');
      return left !== undefined;
    },

    climbOn: (isRight) => {
      const { climb, gameType } = get();
      if (!climb || !gameType) return;
      const next = climbs.climbOn(climb, isRight);
      useGameStore.getState().keepRecord('climb', gameType, next.points);
      set({ climb: next });
    },

    notePath: (pathResult) => set({ pathResult }),

    endFirstMove: () => {
      set({ firstMove: false });
    },

    setHintOpen: (open) => {
      set({ hintOpen: open });
    },

    payForHint: (cost) => {
      const price = rounds.hintPrice(get().round, cost);
      if (price > 0 && !useGameStore.getState().spendStars(price)) return false;
      updateRound(rounds.takeRoundHint);
      return true;
    },

    noteMiss: () => {
      set({ misses: get().misses + 1 });
    },

    keep: (slot, on, state) => {
      if (get().round) set({ kept: { ...get().kept, [slot]: { on, state } } });
    },

    startNextRound: (pathSlot) => {
      const { gameType } = get();
      // Without a slot (a level change, the drill's restart) the round keeps its own.
      if (!gameType) return;
      holdLevel(gameType);
      set({
        ...freshRound(gameType, get().climb !== null),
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
          misses: isSameQuestion ? get().misses : 0,
          problemStartedAt: isSameQuestion ? get().problemStartedAt : Date.now(),
        });
      } else {
        set({ problem: null, problemStartedAt: null, taskDone: false });
      }
    },

    restartProblemTimer: () => {
      if (get().problem) set({ problemStartedAt: Date.now() });
    },

    startTask: () => {
      set({ misses: 0 });
      get().restartProblemTimer();
    },

    submitAnswer: (isCorrect: boolean) => {
      const state = get();
      const newStreak = isCorrect ? state.currentStreak + 1 : 0;

      set({
        currentStreak: newStreak,
      });
    },

    recordRoundAnswer: (isCorrect, options) => {
      if (isCorrect) set({ taskDone: true, misses: 0 });
      else get().noteMiss();
      return updateRound((round) => rounds.recordRoundAnswer(round, isCorrect, options));
    },

    loseRoundLife: () => updateRound(rounds.loseRoundLife),

    gainRoundLife: () => updateRound(rounds.gainRoundLife),

    noteRace: (race) => set({ race }),

    noteRecord: (value) => {
      const { gameType, best } = get();
      const kind = gameType ? gameRegistry.get(gameType)?.record : undefined;
      // An endless game would set records no usual round could break.
      if (!gameType || !kind || !best || get().climb) return;
      useGameStore.getState().keepRecord(kind, gameType, value);
      set({ best: { ...best, made: Math.max(best.made ?? 0, value) } });
    },

    finishTimedRound: (won) => updateRound((round) => rounds.finishTimedRound(round, won)),

    endRound: (result: RoundResult) => {
      set({
        gameState: 'round_over',
        roundResult: result,
        leftRounds: withLeft(get(), null),
      });
    },

    renewRound: (result) => {
      const { round, heldEnd } = get();
      if (!round) return;
      set({
        round: rounds.createRound(round.spec),
        gameStartTime: Date.now(),
        playedBeforeMs: 0,
        leftRounds: withLeft(get(), null),
        score: 0,
        currentStreak: 0,
        heldEnd: result ? { round, result: withEarlier(heldEnd, result) } : heldEnd,
      });
    },

    showHeldEnd: () => {
      const { heldEnd, roundAchievements: achievements, endRound } = get();
      if (!heldEnd) return false;
      set({ round: heldEnd.round, heldEnd: null });
      // Those of rounds that had no end screen of their own are told of here.
      endRound({ ...heldEnd.result, achievements });
      return true;
    },

    noteRoundAchievements: (unlocks: AchievementUnlock[]) => {
      if (unlocks.length === 0) return;
      set((state) => ({ roundAchievements: [...state.roundAchievements, ...unlocks] }));
    },

    changeLevel: (level) => {
      const { gameType } = get();
      if (!gameType) return;
      // At the level it was played at, so before the new one is set.
      tellLeaving(get());
      useGameStore.getState().setLevel(gameType, level);
      get().startNextRound();
    },

    returnToMenu: () => {
      tellLeaving(get());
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
        climb: null,
        heldEnd: null,
        roundResult: null,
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

usePlaySessionStore.subscribe(({ gameState }) => {
  if (gameState !== 'playing') releaseLevel();
});

/** What a view kept about `on` before the child left the round, or null. */
export const keptOf = <T>(slot: KeptSlot, on: unknown): T | null => {
  const kept = usePlaySessionStore.getState().kept[slot];
  return kept && Object.is(kept.on, on) ? (kept.state as T) : null;
};

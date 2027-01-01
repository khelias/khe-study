import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { APP_KEY, GAME_CONFIG, getMechanicIdForGame } from '../games/data';
import {
  recordGameStart,
  recordAnswer as recordStatsAnswer,
  recordLevelUp as recordStatsLevelUp,
  recordScore,
} from '../engine/stats';
import {
  applyRoundToLevel,
  type MechanicLevelProgress,
  type RoundLevelOutcome,
} from '../engine/progression';
import type { Rested } from '../engine/rested';
import { applyAttemptToLearner, type LearnerProfile, type SchoolStage } from '../learner';
import { newestSeen, noteAnswer, noteAsked, restedIn, type SeenItems } from '../learner/seen';
import type { Climb } from '../engine/lallipall';
import type { Forest } from '../engine/ownForest';
import type { Songs } from '../engine/song';
import { purchaseTheme, canApplyTheme } from '../meta/inventory';
import { pickThing, sailOn, type Camps, type CampThing } from '../meta/camps';
import { bringFood, dinersIn, eatUp } from '../meta/food';
import { askOver, campNow, type Guest } from '../meta/guests';
import { createRng } from '../engine/rng';
import type { Food } from '../games/ownForest/foods';
import { bestOf, withRecord, type KeptKind } from '../meta/records';
import type { GamePath, LearnerMeta, ParentFocus } from '../meta/types';
import { completeSlot, localDay, pathAfterFocus, waitingPath, type SlotResult } from '../meta/path';
import { forgetDrafts, readDraft } from '../utils/draft';
import { pathCandidates } from '../games/pathCandidates';
import type { Stats } from '../types/stats';
import {
  applyMechanicLevelToLearner,
  commitActiveLearner,
  commitLearner,
  createActiveLearnerProfile,
  pathLearnerOf,
  levelProgressOf,
  unlockAchievementsFor,
  withAppliedTheme,
  withLearnerMeta,
  writeMechanicLevel,
  type AchievementData,
  withSchoolStage,
} from './gameStoreHelpers';
import { GAME_STORE_VERSION, migrateGameStoreState } from './gameStoreMigration';
import { shareUnchanged } from '../utils/shareUnchanged';
import { deviceStorage, forgetUnread, keepUnread, takeNewer } from './deviceSave';

export { GAME_STORE_VERSION };

export type RoundRecord = RoundLevelOutcome & { newAchievements: AchievementData[] };

export const STAR_PURCHASE_AMOUNT = 50;

export interface GameStore {
  // State
  // Several learners per device. `learners` is the canonical list,
  // `activeLearnerId` selects which one is currently playing, and
  // `activeLearnerProfile` is a kept-in-sync alias for the active entry.
  learners: LearnerProfile[];
  activeLearnerId: string;
  activeLearnerProfile: LearnerProfile;
  soundEnabled: boolean;
  hasSeenTutorial: boolean;
  /** The shop's free stars, for showing the app without playing (ADR 0005 point 5). */
  demoStarsEnabled: boolean;
  /** A parent allows one nameless line a round to our server (ADR 0010). This device's only. */
  sharesPlay: boolean;

  // Actions
  updateStats: (updater: (stats: Stats) => Stats) => void;
  recordAnswer: (isCorrect: boolean, points?: number) => { newAchievements: AchievementData[] };
  recordGameStart: (gameType: string) => { newAchievements: AchievementData[] };
  /**
   * Records a finished round at `level`: a reached round at the highest
   * reached level counts toward the next, and the third raises it.
   */
  recordRoundResult: (
    gameType: string,
    level: number,
    reached: boolean,
    perfect?: boolean,
  ) => RoundRecord;
  /** The level the learner plays at, the highest reached and the rounds toward the next. */
  getLevelProgress: (gameType: string) => { level: number } & MechanicLevelProgress;
  recordMechanicLevelUp: (mechanicId: string, newLevel: number) => void;
  setMechanicVariant: (mechanicId: string, variant: string | null) => void;
  /** Switch the active learner. No-op if id does not exist. */
  setActiveLearner: (id: string) => void;
  /** Create a new learner and append to the list. Returns the new id. */
  addLearner: (params: {
    displayName: string;
    persona?: 'kid' | 'adult';
    schoolStage?: SchoolStage;
  }) => string;
  /** The active learner's kindergarten or grade, which says where every game begins (`withSchoolStage`). */
  setSchoolStage: (stage: SchoolStage) => void;
  /** Give a learner another name; the id and all progress stay. */
  renameLearner: (id: string, displayName: string) => void;
  /** Remove a learner by id. Switches to the first remaining if the
   *  active one is removed; refuses to remove the last learner. */
  removeLearner: (id: string) => void;
  recordSkillAttempt: (
    gameType: string,
    isCorrect: boolean,
    responseTimeMs: number,
    factKey?: string,
  ) => void;
  getLevelForGame: (gameType: string) => number;
  unlockAchievement: (id: string) => void;
  toggleSound: () => void;
  /** Deletes every learner's progress; the caller asks first. */
  resetGame: () => void;
  earnStars: (count: number, reason?: string) => { newAchievements: AchievementData[] };
  spendStars: (count: number) => boolean;
  /** The demo switch's free stars; refused while the switch is off. */
  buyStars: (count: number) => boolean;
  setDemoStarsEnabled: (enabled: boolean) => void;
  setSharesPlay: (sharesPlay: boolean) => void;
  /** A round of Kujundite jooks brings its nuts to the active learner's nest. */
  addNestNuts: (count: number) => void;
  /** The hand has shown the active learner a game's first move. */
  noteMoveShown: (gameType: string) => void;
  /** Whom the active learner races next in a game of Võidujooks. */
  setRace: (gameType: string, rung: number) => void;
  /** The active learner's forest changes, from what is stored by now. */
  changeForest: (how: (forest: Forest) => Forest) => void;
  /** The same for what the learner has won in Lallipall. */
  changeLadder: (how: (climb: Climb) => Climb) => void;
  /** The same as `changeForest` for the songs the learner has kept. */
  changeSongs: (how: (songs: Songs) => Songs) => void;
  /** The active learner made `value` in a game with a record; kept when it is the best. */
  keepRecord: (kind: KeptKind, gameType: string, value: number) => void;
  /** The active learner's path, dealt anew when there is none or the last one is done. */
  ensurePath: (now?: number) => GamePath;
  /** A round from slot `slot` of the path reached its goal; the last one brings a pick, a guest or stars. */
  completePathSlot: (slot: number, gameId: string, now?: number) => SlotResult | null;
  /** Puts a thing on offer into the active learner's camp; false when it was not on offer. */
  pickCampThing: (thing: CampThing) => boolean;
  /** Asks an animal on offer over to the full camps; false when it was not on offer. */
  askGuest: (guest: Guest) => boolean;
  /** A finished round brings food for the camp. */
  bringFood: (seed?: number) => void;
  /** Somebody in the camp eats what lay there. */
  eatFood: (food: Food) => void;
  /** The map has shown the raft sail on from a full camp. */
  sailOn: () => void;
  /** The active learner's focus; the path's open rounds follow it at once. */
  setParentFocus: (focus: ParentFocus | null, now?: number) => void;
  markTutorialSeen: () => void;
  /** Play at a level from 1 to the highest reached; a higher one is refused. */
  setLevel: (gameType: string, level: number) => void;
  updateHighScore: (gameType: string, score: number) => boolean; // Update high score, returns true if new record
  /** What the active learner has met in a game, for its generator to deal by. */
  restedFor: (gameType: string) => Rested;
  noteAsked: (gameType: string, items: readonly string[]) => void;
  /**
   * An answer to an item, `askedNow` when it was not noted as asked before; `right` is null when it was
   * no try. A missed item comes again the next day.
   */
  noteAnswer: (gameType: string, item: string, right: boolean | null, askedNow?: boolean) => void;
  /** Spend stars on a theme, grant it and apply it to the active learner. */
  buyTheme: (themeId: string) => boolean;
  /** Apply an owned (or the default) theme to the active learner. */
  applyTheme: (themeId: string) => boolean;
}

const initialActiveLearner = createActiveLearnerProfile();

type LearnerState = Pick<GameStore, 'learners' | 'activeLearnerId' | 'activeLearnerProfile'>;

const withMeta = withLearnerMeta;

const withCamps = (state: LearnerState, camps: Camps) =>
  commitActiveLearner(state, { ...state.activeLearnerProfile, camps });

/** Changes what a game keeps with the active learner; nothing is written when it stays the same. */
function withOwn<K extends 'forest' | 'ladder' | 'songs' | 'records' | 'guests' | 'food'>(
  state: LearnerState,
  key: K,
  how: (own: LearnerProfile[K]) => LearnerProfile[K],
): Partial<LearnerState> {
  const learner = state.activeLearnerProfile;
  const next = how(learner[key]);
  return next === learner[key] ? {} : commitActiveLearner(state, { ...learner, [key]: next });
}

/** Changes the active learner's memory of one game; nothing is written when it stays the same. */
function changeSeen(
  state: LearnerState,
  set: (patch: Partial<LearnerState>) => void,
  gameType: string,
  change: (met: SeenItems) => SeenItems,
): void {
  const learner = state.activeLearnerProfile;
  const met = learner.seen[gameType] ?? {};
  const next = newestSeen(change(met), GAME_CONFIG[gameType]?.remembers);
  if (next === met) return;
  set(commitActiveLearner(state, { ...learner, seen: { ...learner.seen, [gameType]: next } }));
}

/** New stats (and `extra` meta) for the active learner, and the achievements they unlock. */
function withStats(
  state: LearnerState,
  stats: Stats,
  extra: Partial<LearnerMeta> = {},
  learner: LearnerProfile = state.activeLearnerProfile,
) {
  const { achievementData, unlockedAchievements } = unlockAchievementsFor(
    stats,
    learner.meta.achievements,
  );
  return {
    patch: withMeta(state, { ...extra, stats, achievements: unlockedAchievements }, learner),
    newAchievements: achievementData,
  };
}

/** What of the store is saved; a child deleted while it plays (`takeSave`) is not saved again. */
export const savedState = (state: GameStore) => {
  const isHere = state.learners.some(({ id }) => id === state.activeLearnerId);
  const active = isHere ? state.activeLearnerProfile : state.learners[0]!;
  return {
    learners: state.learners,
    activeLearnerId: active.id,
    activeLearnerProfile: active,
    soundEnabled: state.soundEnabled,
    hasSeenTutorial: state.hasSeenTutorial,
    demoStarsEnabled: state.demoStarsEnabled,
    sharesPlay: state.sharesPlay,
  };
};
export type SavedState = ReturnType<typeof savedState>;

/** Whether the save that could not be read says that a parent has taken the consent back. */
let isConsentGone = false;

/** Takes over what another tab has saved since this one last read or wrote the save. */
export const takeNewerSave = (): void =>
  takeNewer(() => {
    isConsentGone = false;
    void useGameStore.persist.rehydrate();
    if (isConsentGone) useGameStore.setState({ sharesPlay: false });
  });

let held: { learnerId: string; mechanicId: string; level: number } | null = null;

export const releaseLevel = (): void => {
  held = null;
};

/** A round keeps the level it began at, whatever a save taken over says; it is not stored. */
export const holdLevel = (gameType: string): void => {
  releaseLevel();
  const { activeLearnerId: learnerId, getLevelForGame } = useGameStore.getState();
  const mechanicId = getMechanicIdForGame(gameType);
  held = { learnerId, mechanicId, level: getLevelForGame(gameType) };
};

/** A child deleted while it played gives way, once its game has put away what it still had. */
export const endDeleted = (): void => {
  takeNewerSave();
  const state = useGameStore.getState();
  const { activeLearnerId, activeLearnerProfile } = savedState(state);
  if (activeLearnerId !== state.activeLearnerId)
    useGameStore.setState({ activeLearnerId, activeLearnerProfile });
};

/**
 * The save over what is here. The child playing in this tab stays the one; where the save no longer has
 * it, only until its round is left, so that nothing of the round goes to another child.
 */
function takeSave(saved: unknown, here: GameStore): GameStore {
  const next = shareUnchanged(here, { ...here, ...(saved as Partial<SavedState> | undefined) });
  const own = next.learners.find(({ id }) => id === here.activeLearnerId);
  if (!own && !held) return next;
  const { activeLearnerId, activeLearnerProfile } = here;
  return { ...next, activeLearnerId, activeLearnerProfile: own ?? activeLearnerProfile };
}

/** An exception here would start an empty store, which the next write saves over the old one. */
function migrateOrKeep(state: unknown, version: number): SavedState {
  try {
    return migrateGameStoreState(state, version, readDraft) as SavedState;
  } catch (error) {
    keepUnread();
    isConsentGone = (state as Partial<SavedState> | null)?.sharesPlay === false;
    throw error;
  }
}

type Write = (patch: Partial<GameStore> | ((state: GameStore) => Partial<GameStore>)) => void;
type Read = () => GameStore;

/**
 * The save is written whole, so every action begins from the newest one. What is read as a screen is
 * drawn goes by `read`, since taking a save over changes the store.
 */
const fromNewest =
  (make: (set: Write, get: Read, read: Read) => GameStore) =>
  (write: Write, read: Read): GameStore =>
    make(
      (patch) => {
        takeNewerSave();
        write(patch);
      },
      () => {
        takeNewerSave();
        return read();
      },
      read,
    );

export const useGameStore = create<GameStore>()(
  persist(
    fromNewest((set, get, read) => ({
      // Initial state
      learners: [initialActiveLearner],
      activeLearnerId: initialActiveLearner.id,
      activeLearnerProfile: initialActiveLearner,
      soundEnabled: true,
      hasSeenTutorial: false,
      demoStarsEnabled: false,
      sharesPlay: false,

      // Actions
      updateStats: (updater) => {
        const state = get();
        set(withMeta(state, { stats: updater(state.activeLearnerProfile.meta.stats) }));
      },

      recordAnswer: (isCorrect: boolean, points: number = 0) => {
        const state = get();
        let updatedStats = recordStatsAnswer(state.activeLearnerProfile.meta.stats, isCorrect);
        if (points > 0) {
          updatedStats = recordScore(updatedStats, points);
        }
        const { patch, newAchievements } = withStats(state, updatedStats);
        set(patch);
        return { newAchievements };
      },

      recordGameStart: (gameType: string) => {
        const state = get();
        const { patch, newAchievements } = withStats(
          state,
          recordGameStart(state.activeLearnerProfile.meta.stats, gameType),
        );
        set(patch);
        return { newAchievements };
      },

      recordRoundResult: (gameType, level, reached, perfect = false) => {
        const state = get();
        const mechanicId = getMechanicIdForGame(gameType);
        const progress = levelProgressOf(state.activeLearnerProfile, gameType);
        const outcome = applyRoundToLevel(progress, level, reached, perfect);
        const { leveledUp, counted, highestLevel, roundsReached } = outcome;
        if (!counted) return { ...outcome, newAchievements: [] };

        const nextLearner = writeMechanicLevel(state.activeLearnerProfile, mechanicId, Date.now(), {
          difficulty: leveledUp ? highestLevel : level,
          highestLevel,
          roundsReached,
        });
        if (!leveledUp) {
          set(commitActiveLearner(state, nextLearner));
          return { ...outcome, newAchievements: [] };
        }

        const { patch, newAchievements } = withStats(
          state,
          recordStatsLevelUp(nextLearner.meta.stats, gameType, highestLevel),
          {},
          nextLearner,
        );
        set(patch);
        return { ...outcome, newAchievements };
      },

      getLevelProgress: (gameType: string) => {
        return levelProgressOf(read().activeLearnerProfile, gameType);
      },

      recordMechanicLevelUp: (mechanicId: string, newLevel: number) => {
        const state = get();
        const sanitized = Math.max(1, Math.floor(newLevel));
        const nextLearner = applyMechanicLevelToLearner(
          state.activeLearnerProfile,
          mechanicId,
          sanitized,
          Date.now(),
        );
        if (nextLearner !== state.activeLearnerProfile) {
          set(commitActiveLearner(state, nextLearner));
        }
      },

      setMechanicVariant: (mechanicId: string, variant: string | null) => {
        const state = get();
        const learner = state.activeLearnerProfile;
        const existing = learner.mechanicPreference?.[mechanicId];
        if (!existing && variant === null) return;
        const now = Date.now();
        const mechanicPreference = { ...(learner.mechanicPreference ?? {}) };
        if (variant === null) {
          const next = {
            ...(existing ?? { mechanicId, difficulty: 1, lastUpdatedAt: now }),
          };
          delete next.variant;
          mechanicPreference[mechanicId] = { ...next, mechanicId, lastUpdatedAt: now };
        } else {
          mechanicPreference[mechanicId] = {
            ...(existing ?? { mechanicId, difficulty: 1 }),
            mechanicId,
            variant,
            lastUpdatedAt: now,
          };
        }
        set(commitActiveLearner(state, { ...learner, mechanicPreference, updatedAt: now }));
      },

      recordSkillAttempt: (
        gameType: string,
        isCorrect: boolean,
        responseTimeMs: number,
        factKey?: string,
      ) => {
        const state = get();
        const updatedLearner = applyAttemptToLearner(
          state.activeLearnerProfile,
          gameType,
          isCorrect,
          responseTimeMs,
          Date.now(),
          factKey,
        );
        if (updatedLearner !== state.activeLearnerProfile) {
          set(commitActiveLearner(state, updatedLearner));
        }
      },

      unlockAchievement: (id: string) => {
        const state = get();
        const { achievements } = state.activeLearnerProfile.meta;
        if (!achievements.includes(id)) {
          set(withMeta(state, { achievements: [...achievements, id] }));
        }
      },

      getLevelForGame: (gameType: string) => {
        const { activeLearnerId, activeLearnerProfile } = read();
        const isHeld =
          held?.learnerId === activeLearnerId && held.mechanicId === getMechanicIdForGame(gameType);
        return isHeld ? held!.level : levelProgressOf(activeLearnerProfile, gameType).level;
      },

      toggleSound: () => {
        set((state) => ({ soundEnabled: !state.soundEnabled }));
      },

      resetGame: () => {
        const fresh = createActiveLearnerProfile();
        forgetDrafts(get().learners);
        forgetUnread();
        set({
          learners: [fresh],
          activeLearnerId: fresh.id,
          activeLearnerProfile: fresh,
          soundEnabled: true,
          hasSeenTutorial: false,
          demoStarsEnabled: false,
          sharesPlay: false,
        });
      },

      earnStars: (count: number, _reason?: string) => {
        const earned = Math.max(0, count);
        const state = get();
        const { stars, stats } = state.activeLearnerProfile.meta;
        const { patch, newAchievements } = withStats(
          state,
          { ...stats, collectedStars: Math.max(0, stats.collectedStars ?? 0) + earned },
          { stars: stars + earned },
        );
        set(patch);
        return { newAchievements };
      },

      spendStars: (count: number) => {
        if (count <= 0) return false;
        const state = get();
        const { stars } = state.activeLearnerProfile.meta;
        if (stars < count) return false;
        set(withMeta(state, { stars: stars - count }));
        return true;
      },

      buyStars: (count: number) => {
        const state = get();
        if (count <= 0 || !state.demoStarsEnabled) return false;
        set(withMeta(state, { stars: state.activeLearnerProfile.meta.stars + count }));
        return true;
      },

      setDemoStarsEnabled: (enabled: boolean) => {
        set({ demoStarsEnabled: enabled });
      },

      addNestNuts: (count: number) => {
        if (count <= 0) return;
        const state = get();
        set(withMeta(state, { nestNuts: state.activeLearnerProfile.meta.nestNuts + count }));
      },

      noteMoveShown: (gameType: string) => {
        const state = get();
        const { movesShown } = state.activeLearnerProfile.meta;
        const mechanicId = getMechanicIdForGame(gameType);
        if (movesShown.includes(mechanicId)) return;
        set(withMeta(state, { movesShown: [...movesShown, mechanicId] }));
      },

      changeForest: (how) => {
        set((state) => withOwn(state, 'forest', how));
      },
      changeLadder: (how) => {
        set((state) => withOwn(state, 'ladder', how));
      },
      changeSongs: (how) => {
        set((state) => withOwn(state, 'songs', how));
      },
      keepRecord: (kind, gameType, value) => {
        if (kind === 'snake') {
          get().updateStats((stats) =>
            value > (stats.maxSnakeLength || 0) ? { ...stats, maxSnakeLength: value } : stats,
          );
          return;
        }
        if (value <= bestOf(get().activeLearnerProfile, kind, gameType)) return;
        set((state) =>
          withOwn(state, 'records', (records) => withRecord(records, kind, gameType, value)),
        );
      },

      setRace: (gameType: string, rung: number) => {
        const state = get();
        const { races } = state.activeLearnerProfile.meta;
        set(withMeta(state, { races: { ...races, [gameType]: rung } }));
      },

      ensurePath: (now = Date.now()) => {
        const state = get();
        const learner = state.activeLearnerProfile;
        const { meta } = learner;
        const path = waitingPath(meta, pathLearnerOf(learner), pathCandidates(), localDay(now));
        if (path !== meta.path) set(withMeta(state, { path }));
        return path;
      },

      completePathSlot: (slot, gameId, now = Date.now()) => {
        const state = get();
        const learner = state.activeLearnerProfile;
        const result = completeSlot(learner, slot, gameId, localDay(now));
        if (!result) return null;
        const { meta, camps, guests } = result;
        set(withMeta(state, meta, { ...learner, camps, guests }));
        return result;
      },

      pickCampThing: (thing) => {
        const learner = get().activeLearnerProfile;
        const camps = pickThing(learner.camps, learner.id, thing);
        if (camps) set(withCamps(get(), camps));
        return camps !== null;
      },

      askGuest: (guest) => {
        const { id, camps, guests } = get().activeLearnerProfile;
        const next = askOver(camps, guests, id, guest);
        if (next) set((state) => withOwn(state, 'guests', () => next));
        return next !== null;
      },

      bringFood: (seed = Date.now()) => {
        const { camps, guests } = get().activeLearnerProfile;
        const diners = dinersIn(camps, guests, campNow(camps, guests));
        set((state) => withOwn(state, 'food', (food) => bringFood(food, diners, createRng(seed))));
      },

      eatFood: (food) => {
        set((state) => withOwn(state, 'food', (lies) => eatUp(lies, food)));
      },

      sailOn: () => {
        const state = get();
        const { camps } = state.activeLearnerProfile;
        const next = sailOn(camps);
        if (next !== camps) set(withCamps(state, next));
      },

      setParentFocus: (focus, now = Date.now()) => {
        const state = get();
        const learner = state.activeLearnerProfile;
        const day = localDay(now);
        const who = { ...pathLearnerOf(learner), focus };
        const path = pathAfterFocus(learner.meta, who, pathCandidates(), day);
        set(withMeta(state, { focus, path }));
      },

      setSharesPlay: (sharesPlay) => {
        set({ sharesPlay });
      },

      markTutorialSeen: () => {
        set({ hasSeenTutorial: true });
      },

      setLevel: (gameType: string, level: number) => {
        const state = get();
        const mechanicId = getMechanicIdForGame(gameType);
        const { highestLevel } = levelProgressOf(state.activeLearnerProfile, gameType);
        if (level > highestLevel) return;
        const newLevel = Math.max(1, Math.floor(level));
        // Mechanic preference only; skill mastery does not drive the level badge.
        const now = Date.now();
        const nextLearner = applyMechanicLevelToLearner(
          state.activeLearnerProfile,
          mechanicId,
          newLevel,
          now,
        );
        set(commitActiveLearner(state, nextLearner));
      },

      updateHighScore: (gameType: string, score: number) => {
        const state = get();
        const { highScores } = state.activeLearnerProfile.meta;
        if (score <= (highScores[gameType] || 0)) return false;
        set(withMeta(state, { highScores: { ...highScores, [gameType]: score } }));
        return true;
      },

      restedFor: (gameType) => {
        return restedIn(read().activeLearnerProfile.seen[gameType] ?? {}, Date.now());
      },

      noteAsked: (gameType, items) => {
        changeSeen(get(), set, gameType, (met) => noteAsked(met, items, Date.now()));
      },

      noteAnswer: (gameType, item, right, askedNow = false) => {
        const now = Date.now();
        changeSeen(get(), set, gameType, (met) => {
          const asked = askedNow ? noteAsked(met, [item], now) : met;
          return right === null ? asked : noteAnswer(asked, item, right, now);
        });
      },

      setActiveLearner: (id: string) => {
        const state = get();
        const target = state.learners.find((l) => l.id === id);
        if (!target || id === state.activeLearnerId) return;
        set({ activeLearnerId: id, activeLearnerProfile: target });
      },

      addLearner: ({ displayName, persona = 'kid', schoolStage }) => {
        const state = get();
        const base = createActiveLearnerProfile(displayName);
        const newLearner: LearnerProfile = {
          ...base,
          persona,
          schoolStage,
          updatedAt: Date.now(),
        };
        set({
          learners: [...state.learners, newLearner],
        });
        return newLearner.id;
      },

      setSchoolStage: (stage) => {
        const state = get();
        const learner = withSchoolStage(state.activeLearnerProfile, stage, Date.now());
        set(commitActiveLearner(state, learner));
        const { meta } = learner;
        if (!meta.path) return;
        // The path's open rounds are picked anew, for a child of this stage.
        const { day } = meta.path;
        const path = pathAfterFocus(meta, pathLearnerOf(learner), pathCandidates(), day);
        set(withMeta(get(), { path }));
      },

      buyTheme: (themeId: string) => {
        const state = get();
        const learner = state.activeLearnerProfile;
        const result = purchaseTheme(learner.meta, themeId);
        if (!result.ok) return false;
        const { stars, ownedThemeIds } = result;
        set(
          withMeta(
            state,
            { stars, ownedThemeIds },
            withAppliedTheme(learner, result.theme.id, Date.now()),
          ),
        );
        return true;
      },

      applyTheme: (themeId: string) => {
        const state = get();
        const learner = state.activeLearnerProfile;
        if (!canApplyTheme(themeId, learner.meta.ownedThemeIds)) return false;
        if (learner.preferences?.theme === themeId) return true;
        set(commitActiveLearner(state, withAppliedTheme(learner, themeId, Date.now())));
        return true;
      },

      renameLearner: (id, displayName) => {
        const state = get();
        const learner = state.learners.find((l) => l.id === id);
        if (!learner) return;
        set(commitLearner(state, { ...learner, displayName, updatedAt: Date.now() }));
      },

      removeLearner: (id: string) => {
        const state = get();
        if (state.learners.length <= 1) return;
        const remaining = state.learners.filter((l) => l.id !== id);
        if (remaining.length === state.learners.length) return;
        forgetDrafts([{ id }]);
        forgetUnread(id);
        if (state.activeLearnerId === id) {
          const fallback = remaining[0]!;
          set({
            learners: remaining,
            activeLearnerId: fallback.id,
            activeLearnerProfile: fallback,
          });
        } else {
          set({ learners: remaining });
        }
      },
    })),
    {
      name: APP_KEY,
      version: GAME_STORE_VERSION,
      storage: deviceStorage<SavedState>(),
      partialize: savedState,
      migrate: migrateOrKeep,
      merge: takeSave,
    },
  ),
);

// So that this tab also shows what another has saved, and a consent taken back there holds here. A tab
// that was asleep may not be told of a save, so it looks for itself as it is opened again.
window.addEventListener('storage', ({ key }) => {
  if (key === APP_KEY) takeNewerSave();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) takeNewerSave();
});

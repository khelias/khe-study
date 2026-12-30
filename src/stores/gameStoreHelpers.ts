import type { PathLearner } from '../meta/path';
import { checkAchievements } from '../engine/achievements';
import type { MechanicLevelProgress } from '../engine/progression';
import { getMechanicIdForGame } from '../games/data';
import { FIRST_GAME } from '../games/firstGame';
import { startLevel } from '../games/startLevels';
import { DEFAULT_LOCALE, getTranslations } from '../i18n';
import { isNewHere } from '../meta/newHere';
import { stageOf, type SchoolStage } from '../learner/schoolStage';
import {
  createLearnerProfileFromLegacyProgress,
  type LearnerProfile,
  type MechanicPreference,
} from '../learner';
import type { LearnerMeta } from '../meta/types';
import type { Stats } from '../types/stats';
import { getAchievementCopy } from '../utils/achievementCopy';

export interface AchievementData {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

/** What a learner nobody has named is stored as; `learnerName` shows it in the app's language. */
export const DEFAULT_LEARNER_NAME = 'Learner';

/** Fresh learner profile with no recorded mastery. */
export function createActiveLearnerProfile(
  displayName: string = DEFAULT_LEARNER_NAME,
): LearnerProfile {
  return createLearnerProfileFromLegacyProgress({
    displayName,
    legacyProfileId: '__active__',
    levelsByProfile: { __active__: {} },
    locale: DEFAULT_LOCALE,
    now: Date.now(),
  });
}

/**
 * Write helper that keeps `learners[]` and `activeLearnerProfile` in lockstep.
 * Every action that mutates the active learner routes through this helper.
 */
export function commitActiveLearner(
  state: { learners: LearnerProfile[]; activeLearnerId: string },
  next: LearnerProfile,
): { learners: LearnerProfile[]; activeLearnerProfile: LearnerProfile } {
  return {
    learners: state.learners.map((l) => (l.id === state.activeLearnerId ? next : l)),
    activeLearnerProfile: next,
  };
}

/** `next` written over the learner with its id, the active one or another. */
export function commitLearner(
  state: { learners: LearnerProfile[]; activeLearnerId: string },
  next: LearnerProfile,
): { learners: LearnerProfile[]; activeLearnerProfile?: LearnerProfile } {
  if (next.id === state.activeLearnerId) return commitActiveLearner(state, next);
  return { learners: state.learners.map((l) => (l.id === next.id ? next : l)) };
}

/** `learner` (by default the active one) with `meta` patched, committed as the active learner. */
export function withLearnerMeta(
  state: {
    learners: LearnerProfile[];
    activeLearnerId: string;
    activeLearnerProfile: LearnerProfile;
  },
  patch: Partial<LearnerMeta>,
  learner: LearnerProfile = state.activeLearnerProfile,
): { learners: LearnerProfile[]; activeLearnerProfile: LearnerProfile } {
  return commitActiveLearner(state, { ...learner, meta: { ...learner.meta, ...patch } });
}

/** What the path's picker reads of a learner (src/meta/path.ts). */
export function pathLearnerOf(learner: LearnerProfile): PathLearner {
  const skills: Record<string, { attempts: number; correct: number }> = {};
  for (const [id, mastery] of Object.entries(learner.skillMastery)) {
    skills[id] = { attempts: mastery.rollingStats.attempts, correct: mastery.rollingStats.correct };
  }
  const { id, meta, camps } = learner;
  return {
    id,
    stage: stageOf(learner),
    skills,
    focus: meta.focus,
    lastDays: meta.pathDays,
    recent: camps.recent,
    sets: camps.sets,
    first: isNewHere(learner) ? FIRST_GAME : null,
  };
}

export function withAppliedTheme(
  learner: LearnerProfile,
  themeId: string,
  now: number,
): LearnerProfile {
  // Persisted learners validated by `isLearnerProfile` may lack `preferences`.
  const preferences = learner.preferences ?? { locale: DEFAULT_LOCALE };
  return { ...learner, preferences: { ...preferences, theme: themeId }, updatedAt: now };
}

/** A preference stored before v10 has only `difficulty`, which is then the highest level. */
export function readMechanicLevelProgress(
  pref: MechanicPreference | undefined,
): MechanicLevelProgress {
  const difficulty = pref && pref.difficulty > 0 ? pref.difficulty : 1;
  return {
    highestLevel: Math.max(difficulty, pref?.highestLevel ?? difficulty),
    roundsReached: Math.max(0, pref?.roundsReached ?? 0),
  };
}

/**
 * The learner's level in a game and its progress. A game begins where the learner's school stage does; one
 * played before goes up when that start is higher than the one it last had, and never down.
 */
export function levelProgressOf(
  learner: LearnerProfile,
  gameType: string,
): { level: number } & MechanicLevelProgress {
  const pref = learner.mechanicPreference?.[getMechanicIdForGame(gameType)];
  const start = startLevel(gameType, stageOf(learner));
  const progress = readMechanicLevelProgress(pref);
  if (progress.highestLevel < start && (pref?.startedAt ?? 0) < start) {
    return { level: start, highestLevel: start, roundsReached: 0 };
  }
  return { level: pref && pref.difficulty > 0 ? pref.difficulty : 1, ...progress };
}

const hasRisen = (pref: MechanicPreference): boolean =>
  readMechanicLevelProgress(pref).highestLevel > (pref.startedAt ?? 0);

/** The one writer of a mechanic's level: the level played, the highest reached and rounds toward the next. */
export function writeMechanicLevel(
  learner: LearnerProfile,
  mechanicId: string,
  now: number,
  level: { difficulty: number } & MechanicLevelProgress,
): LearnerProfile {
  const existing = learner.mechanicPreference?.[mechanicId];
  const start = startLevel(mechanicId, stageOf(learner));
  const reached = readMechanicLevelProgress(existing).highestLevel;
  // A start above what was earned takes its place, so that is kept beside it.
  const lifted = existing && hasRisen(existing) && reached < start;
  return {
    ...learner,
    mechanicPreference: {
      ...(learner.mechanicPreference ?? {}),
      [mechanicId]: {
        ...(existing ?? { mechanicId }),
        mechanicId,
        ...level,
        startedAt: start,
        ...(lifted && { earned: reached }),
        lastUpdatedAt: now,
      },
    },
    updatedAt: now,
  };
}

/**
 * The learner at a school stage. A game nobody has risen in past where it was begun goes to where the
 * stage begins it, up or down; a level that was earned stays.
 */
export function withSchoolStage(
  learner: LearnerProfile,
  schoolStage: SchoolStage,
  now: number,
): LearnerProfile {
  let next: LearnerProfile = { ...learner, schoolStage, updatedAt: now };
  for (const [mechanicId, pref] of Object.entries(learner.mechanicPreference ?? {})) {
    const start = startLevel(mechanicId, schoolStage);
    if (pref.startedAt === undefined || pref.startedAt === start || hasRisen(pref)) continue;
    const difficulty = Math.max(start, pref.earned ?? 0);
    next = writeMechanicLevel(next, mechanicId, now, {
      difficulty,
      highestLevel: difficulty,
      roundsReached: 0,
    });
  }
  return next;
}

/**
 * Write helper for the mechanic axis. Stores the new level under
 * `mechanicPreference[mechanicId]` and stamps `lastUpdatedAt` without touching `skillMastery`.
 */
export function applyMechanicLevelToLearner(
  learner: LearnerProfile,
  mechanicId: string,
  newLevel: number,
  now: number,
): LearnerProfile {
  const existing = learner.mechanicPreference?.[mechanicId];
  const progress = levelProgressOf(learner, mechanicId);
  const highestLevel = Math.max(progress.highestLevel, newLevel);
  if (existing && existing.difficulty === newLevel && existing.highestLevel === highestLevel) {
    return learner;
  }
  return writeMechanicLevel(learner, mechanicId, now, {
    difficulty: newLevel,
    highestLevel,
    roundsReached: highestLevel > progress.highestLevel ? 0 : progress.roundsReached,
  });
}

/** The achievements the new stats unlock, with their copy, and the unlocked ids after them. */
export function unlockAchievementsFor(
  stats: Stats,
  unlocked: string[],
): { achievementData: AchievementData[]; unlockedAchievements: string[] } {
  const newAchievements = checkAchievements(stats, unlocked);
  if (newAchievements.length === 0) return { achievementData: [], unlockedAchievements: unlocked };
  const t = getTranslations();
  return {
    achievementData: newAchievements.map((a) => {
      const copy = getAchievementCopy(t, a.id);
      return { id: a.id, title: copy.title, desc: copy.desc, icon: a.icon };
    }),
    unlockedAchievements: [...unlocked, ...newAchievements.map((a) => a.id)],
  };
}

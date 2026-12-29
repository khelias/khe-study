import type { LocaleCode, SkillId } from '../curriculum/types';
import type { SchoolStage } from './schoolStage';
import type { Seen } from './seen';
import type { BallState, Climb, Golden } from '../engine/lallipall';
import type { Forest } from '../engine/ownForest';
import type { Songs } from '../engine/song';
import type { Camps } from '../meta/camps';
import type { Meal } from '../meta/food';
import type { Guests } from '../meta/guests';
import type { Records } from '../meta/records';
import type { LearnerMeta } from '../meta/types';

export type Persona = 'kid' | 'adult';

export interface SkillRollingStats {
  attempts: number;
  correct: number;
  avgResponseMs: number;
}

/**
 * Per-fact mastery for closed-set skills (e.g. multiplication 1-5).
 * Each `factKey` (e.g. "4x5") accumulates its own attempts/correct/avgResponseMs
 * so the adaptive engine can pick the weakest fact next. Open-set skills do
 * not populate `factsKnown`.
 */
export interface FactStats {
  attempts: number;
  correct: number;
  avgResponseMs: number;
  lastSeen: number;
}

export interface SkillMastery {
  skillId: SkillId;
  level: number;
  rollingStats: SkillRollingStats;
  factsKnown?: Record<string, FactStats>;
  lastPlayedAt: number;
}

/**
 * Per-mechanic, per-learner UX setting. `difficulty` is the on-screen "TASE N"
 * level for that mechanic (grid size, speed, obstacle density). `variant`
 * captures mode toggles (e.g. picture_pairs emoji_only vs emoji_word). One
 * entry per mechanic id (matches `GameConfig.mechanic` or, for singletons,
 * the gameType id).
 */
export interface MechanicPreference {
  mechanicId: string;
  difficulty: number;
  /** Highest level reached; `difficulty` may be set lower in the level selector. */
  highestLevel?: number;
  /** The highest level earned before a later start lifted the game past it. */
  earned?: number;
  /** Where the learner's school stage began the game when the level was last written. */
  startedAt?: number;
  /** Rounds that reached their goal at `highestLevel`, toward the next level. */
  roundsReached?: number;
  variant?: string;
  lastUpdatedAt: number;
}

export interface LearnerProfile {
  id: string;
  displayName: string;
  persona: Persona;
  /** Where the learner goes to school (`stageOf` reads it). */
  schoolStage?: SchoolStage;
  /** The age in years, asked before the stage was. */
  ageHint?: number;
  preferences: {
    locale: LocaleCode;
    theme?: string;
  };
  skillMastery: Record<SkillId, SkillMastery>;
  mechanicPreference: Record<string, MechanicPreference>;
  /** What the learner has met in each game, so that nothing repeats while there is something new. */
  seen: Seen;
  /** Stars, stats, achievements, high scores and owned themes (ADR 0005 point 4). */
  meta: LearnerMeta;
  /** Beside `meta`, where a build that does not know them would drop them (store v17). */
  camps: Camps;
  /** What has grown in Oma mets; here for the same reason (store v18). */
  forest: Forest;
  /** The map of Lallipall: stars, crates and the hat he wears; here for the same reason (store v23). */
  ladder: Climb;
  /** What Lallipall kept before it had a map (store v19), only for the way back to that game. */
  ball: BallState;
  /** And its golden crates (store v20). */
  golden: Golden;
  /** The songs made and kept in Laulurong, the oldest first (store v21). */
  songs: Songs;
  /** The best race and the longest song repeated (`src/meta/records.ts`, store v21). */
  records: Records;
  /** Who has come to visit the full camps; not inside `camps`, for the same reason (store v21). */
  guests: Guests;
  /** What lies in the camp for its animals; here for the same reason (store v22). */
  food: Meal;
  createdAt: number;
  updatedAt: number;
}

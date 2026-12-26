import type { LocaleCode } from '../curriculum/types';
import type { Stats } from '../types/stats';

export type ThemeTier = 'default' | 'common' | 'rare' | 'special';

export type ThemeAudience = 'kid' | 'adult';

export interface ThemePalette {
  background: string;
}

export interface ThemeDefinition {
  id: string;
  name: Record<LocaleCode, string>;
  description: Record<LocaleCode, string>;
  audience: ThemeAudience;
  tier: ThemeTier;
  cost: number;
  isDefault: boolean;
  palette: ThemePalette;
  /** Resolved URL of the decorative background art, if the theme has one. */
  artUrl?: string;
}

/**
 * A learner's rewards and records (ADR-0001's Meta-progression context,
 * ADR 0005 point 4). The stars earned over time are `stats.collectedStars`,
 * which the star achievements read.
 */
export interface LearnerMeta {
  /** Spendable stars. */
  stars: number;
  stats: Stats;
  /** Unlocked achievement ids. */
  achievements: string[];
  /** Best score per game type. */
  highScores: Record<string, number>;
  /** Nuts carried to the squirrels' nest in Kujundite jooks, over all its rounds. */
  nestNuts: number;
  /** Võidujooks: whom the learner races next in each of its games, as a place among the rivals. */
  races: Record<string, number>;
  /** The game families whose first move the hand has shown. */
  movesShown: string[];
  /** Ids no longer in the catalog are kept and ignored. */
  ownedThemeIds: string[];
  /** The three games being played, or just finished until home deals the next (ADR 0005 point 6). */
  path: GamePath | null;
  /** The day each game was last on a finished path. */
  pathDays: Record<string, string>;
  /** Days in a row with a finished path, from before the camps; kept, and no longer counted. */
  streak: { days: number; lastDay: string | null };
  /** The stickers earned before the camps, oldest first; achievement stickers follow `achievements`. */
  album: AlbumSticker[];
  /** What a parent set the path to practise, behind the device's PIN. */
  focus: ParentFocus | null;
}

/** One of the path's three rounds, done once it reached its goal. */
export interface PathSlot {
  gameId: string;
  done: boolean;
  /**
   * The child picks the game itself. Until it is done `gameId` is one that was dealt, for a build that
   * does not know of the choice, and no screen shows it; then it is the one played.
   */
  free?: true;
}

export interface GamePath {
  /** The learner's local day it was dealt on, `YYYY-MM-DD`. */
  day: string;
  slots: PathSlot[];
}

export interface AlbumSticker {
  stickerId: string;
  /** The game whose path round earned it. */
  gameId: string;
  earnedAt: number;
}

/** A subject of the picker (language, math, logic, memory) or one skill. */
export type ParentFocus = { kind: 'subject'; subject: string } | { kind: 'skill'; skillId: string };

/** The parent's four-digit PIN on this device, kept only as a salted hash. */
export interface ParentPin {
  salt: string;
  hash: string;
}

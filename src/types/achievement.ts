/**
 * Achievement type definitions
 */

import { Stats } from './stats';

// Achievement definition
export interface Achievement {
  id: string;
  icon: string;
  check: (stats: Stats) => boolean;
  /** Where the learner stands towards unlocking it, shown in the achievements modal. */
  progress: (stats: Stats) => { current: number; target: number };
}

// Achievement unlock info
export interface AchievementUnlock {
  id: string;
  title: string;
  desc: string;
  icon: string;
  timestamp?: number;
}

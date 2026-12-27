/**
 * The endless game: one task after another until the three lives are gone, each as hard as the child's
 * answers so far make it. A right answer lifts the height a little and a wrong one drops it by nine
 * times as much, so it settles where nine answers in ten are right: children were found to practise
 * more, the more of it goes right (Jansen et al. 2013). Pure.
 */
import { clamp } from '../utils/clamp';

export interface Climb {
  /** The level of the task on the stage, with the part of the way to the next one. */
  height: number;
  /** A right answer gives as many as its level is, so that a harder task is worth more. */
  points: number;
  right: number;
  /** Something has gone wrong; until then the height is still being looked for. */
  slipped: boolean;
}

/** So many right answers are as much as a usual round, and count as one on the path to the camp. */
export const COUNTS_AS_ROUND = 8;

const TOP = 20;
/** It begins a little under the child's level, where the first answers go right. */
const BELOW = 1;
const SEEKS = 1;
export const RISE = 1 / 3;
export const DROP = 9 * RISE;

export const startClimb = (level: number): Climb => ({
  height: Math.max(1, level - BELOW),
  points: 0,
  right: 0,
  slipped: false,
});

export const climbLevel = ({ height }: Climb): number => Math.floor(height + 1e-9);

export function climbOn(climb: Climb, isRight: boolean): Climb {
  const by = isRight ? (climb.slipped ? RISE : SEEKS) : -DROP;
  return {
    height: clamp(climb.height + by, 1, TOP),
    points: climb.points + (isRight ? climbLevel(climb) : 0),
    right: climb.right + (isRight ? 1 : 0),
    slipped: climb.slipped || !isRight,
  };
}

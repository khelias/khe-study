/** How a finger's way back from where it went down aims him. */
import { clamp } from '../../utils/clamp';
import type { Aim } from './stage/sim';

/** A pull shorter than this is no throw, only a touch. */
const LEAST = 14;
/** The way back that throws with all his strength, on a screen of a height. */
export const fullPull = (height: number): number => Math.min(190, height * 0.3);
const MOST_TURN = 0.75;

export function pullOf(dx: number, dy: number, height: number): Aim | null {
  const far = Math.hypot(dx, dy);
  if (far < LEAST || dy < 4) return null;
  return {
    pull: clamp((far - LEAST) / fullPull(height), 0, 1),
    turn: clamp(Math.atan2(-dx, dy), -MOST_TURN, MOST_TURN),
  };
}

const STEP = 0.04;
const BY_KEY: Readonly<Record<string, Aim>> = {
  ArrowUp: { pull: STEP, turn: 0 },
  ArrowDown: { pull: -STEP, turn: 0 },
  ArrowLeft: { pull: 0, turn: -STEP },
  ArrowRight: { pull: 0, turn: STEP },
};
/** The aim after an arrow key, from half strength straight ahead; null for another key. */
export function aimedBy(key: string, aim: Aim | null): Aim | null {
  const by = BY_KEY[key];
  if (!by) return null;
  const from = aim ?? { pull: 0.5, turn: 0 };
  return {
    pull: clamp(from.pull + by.pull, 0, 1),
    turn: clamp(from.turn + by.turn, -MOST_TURN, MOST_TURN),
  };
}

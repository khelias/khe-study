/** The beaver's deed. The water behind the dam rises, and leaks let it out until they are stopped. */
import type { RngFunction } from '../../types/game';
import { getRandom, randomInt } from '../../engine/rng';

/** A trickle, a stream or a burst. */
export type LeakSize = 1 | 2 | 3;
export interface Leak {
  id: number;
  /** Its place across the dam. */
  at: number;
  size: LeakSize;
  /** Seconds until it grows. */
  grows: number;
}

export interface Dam {
  /** From 0 to 100, where the beaver's door is well under water. */
  water: number;
  leaks: readonly Leak[];
  /** Seconds until the next one springs. */
  next: number;
  logs: number;
  /** Bites taken of the tree that stands there now. */
  bites: number;
  born: number;
  /** Leaks still to spring; the dam holds when they have run out, so the work always ends. */
  left: number;
}

export const PLACES = 6;
export const BITES = 3;
export const MOST_LOGS = 3;
const RISES = 3;
const LETS_OUT: Record<LeakSize, number> = { 1: 1, 2: 2.6, 3: 5 };
/** What is won is never lost below these. */
const MARKS = [0, 33, 66];

export const markOf = (water: number): number => MARKS.filter((mark) => water >= mark).length - 1;
const growsIn = (level: number) => Math.max(4.5, 10 - level);
const springsIn = (level: number) => Math.max(1.8, 4.4 - level * 0.4);
/** The share that springs as a stream at once, so a log is always wanted. */
const strongAt = (level: number) => Math.min(0.5, 0.26 + level * 0.04);
export const mostLeaks = (level: number): number =>
  Math.min(PLACES - 1, 2 + Math.floor((level + 1) / 2));

/** One leak is there from the start, so the child sees at once what to do. */
export const startDam = (level: number, rng: RngFunction): Dam => ({
  water: 0,
  leaks: [{ id: 0, at: randomInt(1, PLACES - 2, rng), size: 1, grows: growsIn(level) + 6 }],
  next: 6,
  logs: 1,
  bites: 0,
  born: 1,
  left: 9 + level,
});

export const isHeld = ({ water }: Dam): boolean => water >= 100;

/** The dam `dt` seconds later. */
export function flow(dam: Dam, dt: number, level: number, rng: RngFunction): Dam {
  if (isHeld(dam)) return dam;
  let { next, born, left } = dam;
  const leaks: Leak[] = dam.leaks.map((leak) => {
    const grows = leak.grows - dt;
    if (grows > 0 || leak.size === 3) return { ...leak, grows };
    return { ...leak, size: (leak.size + 1) as LeakSize, grows: growsIn(level) };
  });
  next -= dt;
  if (next <= 0) {
    const free = Array.from({ length: PLACES }, (_, i) => i).filter(
      (at) => !leaks.some((leak) => leak.at === at),
    );
    if (left > 0 && leaks.length < mostLeaks(level)) {
      leaks.push({
        id: born,
        at: getRandom(free, rng)!,
        size: rng() < strongAt(level) ? 2 : 1,
        grows: growsIn(level),
      });
      born += 1;
      left -= 1;
    }
    next = springsIn(level) * (0.75 + rng() * 0.5);
  }
  const out = leaks.reduce((sum, { size }) => sum + LETS_OUT[size], 0);
  const floor = MARKS[markOf(dam.water)]!;
  const water = Math.min(100, Math.max(floor, dam.water + (RISES - out) * dt));
  return { ...dam, water, leaks, next, born, left };
}

export type Stuff = 'mud' | 'log';

/** What is put on a leak: mud stops a trickle only, and a log makes a trickle of more, which does not grow again. */
export function plug(dam: Dam, id: number, stuff: Stuff): { dam: Dam; holds: boolean } {
  const leak = dam.leaks.find((one) => one.id === id);
  if (!leak || (stuff === 'log' && dam.logs === 0)) return { dam, holds: false };
  if (stuff === 'mud' && leak.size > 1) return { dam, holds: false };
  const leaks =
    leak.size === 1
      ? dam.leaks.filter((one) => one !== leak)
      : dam.leaks.map((one) =>
          one === leak ? { ...leak, size: 1 as const, grows: Infinity } : one,
        );
  return { dam: { ...dam, leaks, logs: dam.logs - (stuff === 'log' ? 1 : 0) }, holds: true };
}

/** A bite at the tree; the last one fells it, and it becomes a log. */
export function gnaw(dam: Dam): Dam {
  if (dam.logs >= MOST_LOGS) return dam;
  const bites = dam.bites + 1;
  return bites < BITES ? { ...dam, bites } : { ...dam, bites: 0, logs: dam.logs + 1 };
}

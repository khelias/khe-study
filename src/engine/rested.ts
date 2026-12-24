/**
 * Dealing what the learner has not met lately: the ones due again after a mistake first, then those
 * never met, then the ones met longest ago. What was met is in `src/learner/seen.ts`; a generator
 * gets it as `context.rested`.
 */
import { shuffle } from './rng';
import type { RngFunction } from '../types/game';

export interface Rested {
  /** Below 0 due again, 0 never met, and above it the higher the later it was met. */
  rankOf(item: string): number;
  isDue(item: string): boolean;
  /** Something of this game waits to be asked again. */
  anyDue: boolean;
  /** Dealt now, so it comes last in what is still to be dealt of the same problem. */
  note(...items: string[]): void;
}

/** One word comes in capitals at one level and in small letters at another. */
export const itemKey = (item: string): string => item.toLowerCase();

/** `rank` is asked by `itemKey`. */
export function restedBy(rank: (key: string) => number, anyDue = false): Rested {
  const dealt = new Map<string, number>();
  const rankOf = (item: string) => dealt.get(itemKey(item)) ?? rank(itemKey(item));
  return {
    anyDue,
    rankOf,
    isDue: (item) => rankOf(item) < 0,
    note: (...items) => {
      // Later than any time a device has met something.
      for (const item of items)
        dealt.set(itemKey(item), Number.MAX_SAFE_INTEGER / 1024 + dealt.size);
    },
  };
}

/** For a learner who has met nothing. */
export const nothingMet = (): Rested => restedBy(() => 0);

/** The pool in the order to deal it, by chance among equals. */
export function restedFirst<T>(
  pool: readonly T[],
  itemOf: (one: T) => string,
  rested: Rested,
  rng: RngFunction,
): T[] {
  return shuffle([...pool], rng).sort(
    (a, b) => rested.rankOf(itemOf(a)) - rested.rankOf(itemOf(b)),
  );
}

const TRIES = 40;

/**
 * Out of what `deal` makes up, the one with the most items that are due, and then the one whose items
 * the learner has met least and longest ago. What is due comes back only if `deal` happens on it.
 */
export function leastMet<T>(deal: () => T, itemsOf: (one: T) => string[], rested: Rested): T {
  let best: { one: T; due: number; met: number } | null = null;
  for (let tries = 1; ; tries++) {
    const one = deal();
    const items = itemsOf(one);
    const due = items.filter((item) => rested.isDue(item)).length;
    const met = items.reduce((sum, item) => sum + Math.max(0, rested.rankOf(item)), 0);
    if (!best || due > best.due || (due === best.due && met < best.met)) best = { one, due, met };
    const done = best.met === 0 && (best.due > 0 || !rested.anyDue);
    if (done || tries >= TRIES) return best.one;
  }
}

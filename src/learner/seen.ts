/**
 * What a learner has met in each game, so that a game asks first what they have not met, then what
 * they met longest ago, and what went wrong comes first again the next day (ADR 0002). An item is what
 * a game's `itemsOf` names: a word, a sum, a figure, a question.
 */
import { itemKey, restedBy, type Rested } from '../engine/rested';

export interface SeenItem {
  /** When it was last asked. */
  at: number;
  /** When it last went wrong, until it goes right when asked anew. */
  missed?: number;
}
export type SeenItems = Readonly<Record<string, SeenItem>>;
/** By game id. */
export type Seen = Readonly<Record<string, SeenItems>>;

/** The most items kept for a game that names no number of its own (`GameConfig.remembers`). */
export const SEEN_CAP = 200;

/** What a generator deals by. */
export function restedIn(items: SeenItems, now: number): Rested {
  const today = new Date(now).setHours(0, 0, 0, 0);
  const isDue = ({ at, missed }: SeenItem) => missed !== undefined && Math.max(at, missed) < today;
  return restedBy((key) => {
    const met = items[key];
    return met ? (isDue(met) ? -1 : met.at) : 0;
  }, Object.values(items).some(isDue));
}

/** The items asked last. */
export const newestSeen = (items: SeenItems, most = SEEN_CAP): SeenItems => {
  const all = Object.entries(items);
  if (all.length <= most) return items;
  return Object.fromEntries(all.sort(([, a], [, b]) => b.at - a.at).slice(0, most));
};

export function noteAsked(items: SeenItems, asked: readonly string[], now: number): SeenItems {
  if (asked.length === 0) return items;
  const next = { ...items };
  for (const key of asked.map(itemKey)) next[key] = { ...next[key], at: now };
  return next;
}

export function noteAnswer(items: SeenItems, item: string, right: boolean, now: number): SeenItems {
  const key = itemKey(item);
  const met = items[key] ?? { at: now };
  if (!right) return { ...items, [key]: { ...met, missed: now } };
  // A right answer after a wrong one, with nothing asked anew between them, does not count.
  if (met.missed === undefined || met.missed >= met.at) return items;
  return { ...items, [key]: { at: met.at } };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const isTime = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** A stored memory as a whole one: what is malformed was never met. */
export function normalizeSeen(value: unknown): Seen {
  if (!isRecord(value)) return {};
  const seen: Record<string, SeenItems> = {};
  for (const [game, items] of Object.entries(value)) {
    if (!isRecord(items)) continue;
    seen[game] = Object.fromEntries(
      Object.entries(items).flatMap(([item, met]) =>
        isRecord(met) && isTime(met.at)
          ? [[item, { at: met.at, ...(isTime(met.missed) ? { missed: met.missed } : {}) }]]
          : [],
      ),
    );
  }
  return seen;
}

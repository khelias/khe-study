/**
 * The save on this device, which every tab of the app reads and writes whole. A tab remembers which text it
 * last read or wrote, so that it can tell when another has saved since.
 */
import { createJSONStorage } from 'zustand/middleware';
import { APP_KEY } from '../games/appKey';

/** Where a save stays that could not be brought up to date. */
export const UNREAD_KEY = `${APP_KEY}:unread`;
export const UNREAD_LATEST_KEY = `${UNREAD_KEY}:latest`;

let device: Storage | null = null;
let known: string | null = null;
let isTaking = false;

/** For `persist`; undefined where the browser keeps nothing. */
export const deviceStorage = <S>() =>
  createJSONStorage<S>(() => {
    const kept = window.localStorage;
    device = kept;
    return {
      getItem: (name) => (known = kept.getItem(name)),
      setItem: (name, save) => {
        // Written back at once, two tabs of different builds would answer each other for ever.
        if (isTaking) return;
        kept.setItem(name, save);
        known = save;
      },
      removeItem: (name) => kept.removeItem(name),
    };
  });

/** Has `take` read the save when another tab has made it. */
export function takeNewer(take: () => void): void {
  const save = device?.getItem(APP_KEY);
  if (!save || save === known) return;
  isTaking = true;
  try {
    take();
  } finally {
    isTaking = false;
  }
}

/**
 * Keeps the save just read, which the next write here takes the place of. The first one kept stays, and
 * the latest beside it: play may have gone on from nothing in between.
 */
export function keepUnread(): void {
  if (!device || !known) return;
  const first = device.getItem(UNREAD_KEY);
  if (first !== known) device.setItem(first ? UNREAD_LATEST_KEY : UNREAD_KEY, known);
}

/** Who is deleted is not left in a copy; the copies with others alone stay. */
export function forgetUnread(learner?: string): void {
  for (const key of [UNREAD_KEY, UNREAD_LATEST_KEY]) {
    if (learner === undefined || device?.getItem(key)?.includes(learner)) device?.removeItem(key);
  }
}

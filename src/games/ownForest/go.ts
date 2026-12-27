/** What the helps share in how a go runs: a hint for one who is stuck, words that pass, and the end. */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { playMoment } from '../../engine/audio';
import type React from 'react';

/** True once nothing has come of it for so long; it starts anew with `since`. */
export function useStuck(since: unknown, off: boolean, after = 9000): boolean {
  const [stuck, setStuck] = useState<unknown>(null);
  const key = String(since);
  useEffect(() => {
    if (off) return;
    const timer = setTimeout(() => setStuck(key), after);
    return () => clearTimeout(timer);
  }, [key, off, after]);
  return !off && stuck === key;
}

/** Something said for a while; the same said again stays as long anew. */
export function useSaid<T>(ms = 3600) {
  const [said, setSaid] = useState<{ what: T } | null>(null);
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(null), ms);
    return () => clearTimeout(timer);
  }, [said, ms]);
  const say = useCallback((what: T | null) => setSaid(what === null ? null : { what }), []);
  return [said ? said.what : null, say] as const;
}

/** Does something later, unless the child has left by then. */
export function useLater(): (what: () => void, ms: number) => void {
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);
  return useCallback((what, ms) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      what();
    }, ms);
    timers.current.add(timer);
  }, []);
}

const onSight = (tell: () => void) => {
  document.addEventListener('visibilitychange', tell);
  return () => document.removeEventListener('visibilitychange', tell);
};
/** Whether the app is out of sight; what runs against the child waits then. */
export const useHidden = (): boolean => useSyncExternalStore(onSight, () => document.hidden);

/** A finger put on a button, such as the way out, is no move of the game. */
export const onButton = ({ target }: React.PointerEvent): boolean =>
  target instanceof Element && target.closest('button') !== null;

/** When a tune begins, in seconds, that must not lie over the call of the last one helped. */
export const AFTER_CALL = 1.3;

/** Counts the help once all is done, and then shows the card. */
export function useEnd(
  all: boolean,
  onHelped: () => void,
  soundEnabled: boolean,
  ms = 2200,
  /** When the closing tune begins, in seconds. */
  tune = 0.7,
): boolean {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!all) return;
    onHelped();
    playMoment('roundEnd', soundEnabled, tune);
    const timer = setTimeout(() => setOver(true), ms);
    return () => clearTimeout(timer);
    // Once, when it is done.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all]);
  return over;
}

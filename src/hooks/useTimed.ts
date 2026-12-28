/** What passes by itself after a while, and is dropped when the child leaves before that. */
import { useCallback, useEffect, useRef, useState } from 'react';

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

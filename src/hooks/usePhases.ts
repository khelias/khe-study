import { useRef, useState } from 'react';

/**
 * A round that goes through phases on the game loop's time. The loop reads `nowRef`, since a frame
 * may come before React has drawn the last change; `sinceRef` counts the seconds of the phase, which
 * the loop adds to and a new phase begins anew. `keep` gets the round after each change, for when the
 * child leaves it before its end.
 */
export function usePhases<State extends { phase: string }>(
  initial: State | (() => State),
  keep: (now: State) => void,
) {
  const [now, setNow] = useState(initial);
  const nowRef = useRef(now);
  const sinceRef = useRef(0);
  const change = (to: Partial<State>) => {
    if (to.phase) sinceRef.current = 0;
    nowRef.current = { ...nowRef.current, ...to };
    setNow(nowRef.current);
    keep(nowRef.current);
  };
  return { now, nowRef, sinceRef, change };
}

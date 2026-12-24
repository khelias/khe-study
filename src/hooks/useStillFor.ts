import { useEffect, useState } from 'react';

interface Limits {
  /** Milliseconds without a touch after which each is due. */
  nudge: number;
  lamp: number;
}
type Due = Record<keyof Limits, boolean>;
const NOTHING: Due = { nudge: false, lamp: false };

/**
 * What is due for a child who has touched nothing for a while, counted anew from every change of
 * `task` and only while the game waits. A mouse that moves is playing: some games are led by it.
 */
export function useStillFor({ nudge, lamp }: Limits, waits: boolean, task: unknown): Due {
  const [due, setDue] = useState(NOTHING);
  useEffect(() => {
    if (!waits) return;
    let since = Date.now();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // One timer runs on through a drag, and only looks again when it is due.
    const look = () => {
      const still = Date.now() - since;
      setDue({ nudge: still >= nudge, lamp: still >= lamp });
      const next = [nudge, lamp].filter((ms) => ms > still);
      timer = next.length > 0 ? setTimeout(look, Math.min(...next) - still) : undefined;
    };
    const touched = () => {
      since = Date.now();
      setDue(NOTHING);
      timer ??= setTimeout(look, Math.min(nudge, lamp));
    };
    touched();
    const events = ['pointerdown', 'pointermove', 'keydown'] as const;
    for (const event of events) window.addEventListener(event, touched, true);
    return () => {
      clearTimeout(timer);
      setDue(NOTHING);
      for (const event of events) window.removeEventListener(event, touched, true);
    };
  }, [nudge, lamp, waits, task]);
  return due;
}

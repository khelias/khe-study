import { useEffect, useRef } from 'react';
import { startSitting, type Sitting } from '../../engine/played';

/**
 * The sitting on the track that is played, null away from one. It is the view's, not the track's, which
 * is taken down whenever the phone takes the graphics away.
 */
export function useSitting(game: string, track: number | null) {
  const sittingRef = useRef<{ track: number; sitting: Sitting; open: boolean } | null>(null);
  useEffect(() => {
    if (track === null) return;
    // The same one again when React in development takes the view down and puts it back.
    const held =
      sittingRef.current?.track === track && !sittingRef.current.open
        ? sittingRef.current
        : { track, sitting: startSitting(game, track + 1), open: true };
    held.open = true;
    sittingRef.current = held;
    return () => {
      held.open = false;
      // Not at once, for the same reason.
      queueMicrotask(() => {
        if (held.open) return;
        held.sitting.leave();
        if (sittingRef.current === held) sittingRef.current = null;
      });
    };
  }, [game, track]);
  return sittingRef;
}

import { useEffect, useMemo, useRef } from 'react';
import type { Touch } from '../../engine/shapeDash';

/** What is down: a finger by its pointer, or Space. */
type Finger = number | 'key';

/** The fingers and Space on the run, as its loop reads them. One put down under a sheet is not read. */
export function useTouch(paused: boolean) {
  const downRef = useRef(new Set<Finger>());
  const pressedRef = useRef(false);
  const pausedRef = useRef(paused);

  useEffect(() => {
    pausedRef.current = paused;
    // Still held when the sheet closes, it holds nothing.
    downRef.current.clear();
    pressedRef.current = false;
  }, [paused]);

  useEffect(() => {
    const down = downRef.current;
    const lift = (event: PointerEvent) => down.delete(event.pointerId);
    const liftKey = (event: KeyboardEvent) => {
      if (event.key === ' ') down.delete('key');
    };
    const liftAll = () => down.clear();
    window.addEventListener('pointerup', lift);
    window.addEventListener('pointercancel', lift);
    window.addEventListener('keyup', liftKey);
    window.addEventListener('blur', liftAll);
    return () => {
      window.removeEventListener('pointerup', lift);
      window.removeEventListener('pointercancel', lift);
      window.removeEventListener('keyup', liftKey);
      window.removeEventListener('blur', liftAll);
    };
  }, []);

  return useMemo(
    () => ({
      press: (finger: Finger) => {
        if (pausedRef.current) return;
        downRef.current.add(finger);
        pressedRef.current = true;
      },
      /** At a gate: a finger still down holds nothing after it. */
      release: () => downRef.current.clear(),
      /** What the finger does now; a press is read once. */
      read: (): Touch => {
        const touch = { down: downRef.current.size > 0, pressed: pressedRef.current };
        pressedRef.current = false;
        return touch;
      },
    }),
    [],
  );
}

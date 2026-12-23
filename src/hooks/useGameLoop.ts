import { useEffect, useRef } from 'react';

/**
 * Calls `frame` with the seconds since the last one while `running`: with a sheet over the game or
 * in a tab out of sight nothing moves, and it goes on from where it was. A frame that took longer
 * than `longest` moves the game only that far.
 */
export function useGameLoop(running: boolean, frame: (dt: number) => void, longest = 0.05): void {
  const frameRef = useRef(frame);
  useEffect(() => {
    frameRef.current = frame;
  });
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let id = requestAnimationFrame(function loop(now) {
      frameRef.current(Math.min(longest, Math.max(0, now - last) / 1000));
      last = now;
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, [running, longest]);
}

import { useCallback, useMemo, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Direction } from '../types/game';

/** How far a finger travels before it counts as a swipe. */
export const SWIPE_THRESHOLD_PX = 24;

interface SwipeHandlers {
  onPointerDown: (event: ReactPointerEvent) => void;
  onPointerMove: (event: ReactPointerEvent) => void;
  onPointerUp: (event: ReactPointerEvent) => void;
  onPointerCancel: (event: ReactPointerEvent) => void;
}

/**
 * Swipes and taps on one element, from pointer events. A drag of at least
 * `SWIPE_THRESHOLD_PX` along its dominant axis is a swipe in that direction; a
 * finger that keeps moving starts the next swipe from where the last one fired.
 * A touch that never travelled that far is a tap. The element carries
 * `touch-action: none`, or the browser scrolls instead.
 */
export const useSwipe = (
  onSwipe: (direction: Direction) => void,
  onTap?: () => void,
): SwipeHandlers => {
  const gesture = useRef<{ id: number; x: number; y: number; swiped: boolean } | null>(null);

  const onPointerDown = useCallback((event: ReactPointerEvent) => {
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, swiped: false };
  }, []);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent) => {
      const g = gesture.current;
      if (!g || g.id !== event.pointerId) return;
      const dx = event.clientX - g.x;
      const dy = event.clientY - g.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD_PX) return;
      g.swiped = true;
      g.x = event.clientX;
      g.y = event.clientY;
      if (Math.abs(dx) >= Math.abs(dy)) onSwipe(dx > 0 ? 'RIGHT' : 'LEFT');
      else onSwipe(dy > 0 ? 'DOWN' : 'UP');
    },
    [onSwipe],
  );

  const onPointerUp = useCallback(
    (event: ReactPointerEvent) => {
      const g = gesture.current;
      if (!g || g.id !== event.pointerId) return;
      gesture.current = null;
      if (!g.swiped) onTap?.();
    },
    [onTap],
  );

  const onPointerCancel = useCallback(() => {
    gesture.current = null;
  }, []);

  return useMemo(
    () => ({ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }),
    [onPointerDown, onPointerMove, onPointerUp, onPointerCancel],
  );
};

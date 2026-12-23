import { useRef, useState } from 'react';

/** A finger that moves less than this has not begun to drag. */
const SLOP = 8;

interface Drag {
  dx: number;
  dy: number;
}

/**
 * Dragging a button by pointer events: `drag` says how far it is, `onDrop` how far it was let go.
 * A tap stays the button's own click. The finger that took hold has it until it lets go.
 */
export function useDrag(movable: boolean, onDrop: (dx: number, dy: number) => void) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const held = useRef<{ pointer: number; x: number; y: number; moved: boolean } | null>(null);
  const dropped = useRef(false);

  const handlers = {
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      if (held.current) return;
      dropped.current = false;
      if (!movable || event.button !== 0) return;
      held.current = {
        pointer: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        moved: false,
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      const from = held.current;
      if (from?.pointer !== event.pointerId) return;
      const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
      if (!from.moved && Math.hypot(dx, dy) < SLOP) return;
      from.moved = true;
      setDrag({ dx, dy });
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
      const from = held.current;
      if (from?.pointer !== event.pointerId) return;
      held.current = null;
      if (!from.moved) return;
      dropped.current = true;
      setDrag(null);
      onDrop(event.clientX - from.x, event.clientY - from.y);
    },
    onPointerCancel: (event: React.PointerEvent<HTMLElement>) => {
      if (held.current?.pointer !== event.pointerId) return;
      held.current = null;
      setDrag(null);
    },
  };

  /** True once after a drag: the click that follows it is not a tap. */
  const wasDrag = (): boolean => {
    const was = dropped.current;
    dropped.current = false;
    return was;
  };

  return { drag, handlers, wasDrag };
}

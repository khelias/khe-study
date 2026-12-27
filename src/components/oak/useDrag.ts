import { useRef, useState } from 'react';

/** A finger that moves less than this has not begun to drag. */
export const SLOP = 8;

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
  const held = useRef<{
    pointer: number;
    x: number;
    y: number;
    moved: boolean;
    go: number;
  } | null>(null);
  const dropped = useRef(false);
  // What a finger still holds when its turn is over does not come along to the next.
  const [go, setGo] = useState({ movable, count: 0 });
  if (go.movable !== movable) {
    setGo({ movable, count: go.count + 1 });
    setDrag(null);
  }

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
        go: go.count,
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      const from = held.current;
      if (from?.pointer !== event.pointerId || from.go !== go.count) return;
      const [dx, dy] = [event.clientX - from.x, event.clientY - from.y];
      if (!from.moved && Math.hypot(dx, dy) < SLOP) return;
      from.moved = true;
      setDrag({ dx, dy });
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
      const from = held.current;
      if (from?.pointer !== event.pointerId) return;
      held.current = null;
      if (from.go !== go.count) dropped.current = true;
      if (!from.moved || from.go !== go.count) return;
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

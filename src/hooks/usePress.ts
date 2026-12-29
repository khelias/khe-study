import { useContext, useRef, type MouseEvent, type PointerEvent } from 'react';
import { PanContext } from '../components/scenes/pan';
import { isAudioAwake } from '../engine/audio';

/**
 * For what sounds when it is touched: it answers as the finger comes down, not as it goes up. A page's first
 * touch waits for the click, since a browser lets no sound begin before it, and so does the keyboard. So does
 * a touch in a scene that can be moved: the finger may have come down to move it.
 */
export function usePress(act: () => void) {
  const answered = useRef(false);
  const pan = useContext(PanContext);
  return {
    onPointerDown: ({ button, isPrimary }: PointerEvent) => {
      if (!isPrimary) return;
      answered.current = button === 0 && isAudioAwake() && !pan?.movable;
      if (answered.current) act();
    },
    onPointerCancel: () => {
      answered.current = false;
    },
    onClick: ({ detail }: MouseEvent) => {
      // A click without a pointer has no `detail`.
      if (detail === 0 || !answered.current) act();
      answered.current = false;
    },
  };
}

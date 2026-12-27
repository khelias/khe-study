import { useRef, type MouseEvent, type PointerEvent } from 'react';
import { isAudioAwake } from '../engine/audio';

/**
 * For what sounds when it is touched: it answers as the finger comes down, not as it goes up. A page's first
 * touch waits for the click, since a browser lets no sound begin before it, and so does the keyboard.
 */
export function usePress(act: () => void) {
  const answered = useRef(false);
  return {
    onPointerDown: ({ button, isPrimary }: PointerEvent) => {
      if (!isPrimary) return;
      answered.current = button === 0 && isAudioAwake();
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

import { useEffect, useRef } from 'react';

/** The keys of the field, wherever the focus is but on a button or in a dialog; `onDown` says whether a key was its. */
export function useFieldKeys(
  onDown: (event: KeyboardEvent) => boolean,
  onUp?: (event: KeyboardEvent) => void,
): void {
  const keysRef = useRef({ onDown, onUp });
  useEffect(() => {
    keysRef.current = { onDown, onUp };
  });
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const on = event.target instanceof Element ? event.target : null;
      if (on?.closest('[role="dialog"], button')) return;
      if (keysRef.current.onDown(event)) event.preventDefault();
    };
    const up = (event: KeyboardEvent) => keysRef.current.onUp?.(event);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
}

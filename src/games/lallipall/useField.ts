/** Brings the live 3D in when the game is opened, on a canvas of its own, and gives it up with the game. */
import { useEffect, useRef, useState } from 'react';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { noteWebgl } from '../../utils/webgl';
import type { Act } from './act';
import type { Field, FieldListener } from './stage/field';

export type FieldStatus = 'loading' | 'ready' | 'cannot' | 'missed';

/** What happens on the field is told to whoever is in `actRef` by then. */
export function useField(actRef: React.RefObject<Act | null>) {
  const holderRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<Field | null>(null);
  const [status, setStatus] = useState<FieldStatus>('loading');
  /** Counts up with every field brought in, so that who uses it lays the track anew. */
  const [made, setMade] = useState(0);
  const [lost, setLost] = useState(0);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    const holder = holderRef.current;
    if (!holder) return;
    let gone = false;
    const canvas = document.createElement('canvas');
    canvas.className = 'absolute inset-0 h-full w-full';
    canvas.setAttribute('aria-hidden', 'true');
    holder.append(canvas);
    const fit = () => fieldRef.current?.resize(holder.clientWidth, holder.clientHeight);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    // A phone may take the graphics away while the app is out of sight; then all of it is made again.
    const onLost = (event: Event) => {
      event.preventDefault();
      setStatus('loading');
      setLost((times) => times + 1);
    };
    canvas.addEventListener('webglcontextlost', onLost);
    const heard: FieldListener = {
      onEvent: (event) => actRef.current?.onEvent?.(event),
      onStill: (left) => actRef.current?.onStill?.(left),
      onHome: () => actRef.current?.onHome?.(),
      onWaits: (waits) => actRef.current?.onWaits?.(waits),
    };
    import('./stage')
      .then(({ openField }) => openField(canvas, heard, calm))
      .then((field) => {
        if (gone) return field?.dispose();
        // Refused right after it was lost, it may well come the next time.
        if (!field && lost > 0) return setStatus('missed');
        noteWebgl(field !== null);
        if (!field) return setStatus('cannot');
        fieldRef.current = field;
        fit();
        observer?.observe(holder);
        setMade((times) => times + 1);
        setStatus('ready');
      })
      .catch(() => !gone && setStatus('missed'));
    return () => {
      gone = true;
      observer?.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      fieldRef.current?.dispose();
      fieldRef.current = null;
      canvas.remove();
    };
  }, [actRef, calm, lost]);

  return { holderRef, fieldRef, status, made, calm };
}

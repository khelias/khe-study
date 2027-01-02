import { useCallback, useEffect, useRef, useState } from 'react';
import { playRecording } from '../../engine/audio';
import type { ForestAnimal } from '../../engine/ownForest';
import { voiceMs, voiceUrl } from '../../components/animals/voices';

/** One voice at a time, and whose it is while it sounds; nobody calls while the page is out of sight. */
export function useCall(soundEnabled: boolean) {
  const stop = useRef<() => void>(() => undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const waiting = useRef(false);
  const [calling, setCalling] = useState<ForestAnimal | null>(null);
  const [last, setLast] = useState<ForestAnimal | null>(null);
  const [away, setAway] = useState(false);
  const hush = useCallback(() => {
    stop.current();
    clearTimeout(timer.current);
    waiting.current = false;
    setCalling(null);
  }, []);
  /** Whatever comes in the meantime takes the place of a call that waits its turn. */
  const call = useCallback(
    (id: ForestAnimal, after = 0) => {
      hush();
      const begin = () => {
        waiting.current = false;
        stop.current = playRecording(voiceUrl(id), soundEnabled);
        setCalling(id);
        setLast(id);
        timer.current = setTimeout(() => setCalling(null), voiceMs(id));
      };
      if (after) {
        waiting.current = true;
        timer.current = setTimeout(begin, after);
      } else begin();
    },
    [hush, soundEnabled],
  );
  /** A call heard again does not take the place of one that waits its turn. */
  const callAgain = useCallback(
    (id: ForestAnimal) => {
      if (!waiting.current) call(id);
    },
    [call],
  );
  useEffect(() => {
    const hide = () => {
      setAway(document.hidden);
      if (document.hidden) hush();
    };
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      stop.current();
      clearTimeout(timer.current);
    };
  }, [hush]);
  return { calling, last, away, call, callAgain };
}

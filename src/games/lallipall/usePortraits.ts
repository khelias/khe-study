import { useEffect, useState } from 'react';
import type { Friend } from '../../engine/lallipall';
import type { OnField, Portraits } from './act';

/**
 * Pictures of these friends, taken on the field one at a time, so that the game does not stand still for
 * them, and each once.
 */
export function usePortraits(
  { fieldRef, made }: Pick<OnField, 'fieldRef' | 'made'>,
  whom: readonly Friend[],
): Portraits {
  const [taken, setTaken] = useState<Portraits>({});
  const next = whom.find((who) => !taken[who]);
  useEffect(() => {
    if (made === 0 || !next) return;
    const timer = setTimeout(() => {
      const picture = fieldRef.current?.portrait(next);
      if (picture) setTaken((old) => ({ ...old, [next]: picture }));
    }, 0);
    return () => clearTimeout(timer);
  }, [fieldRef, made, next]);
  return taken;
}

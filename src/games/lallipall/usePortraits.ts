import { useEffect, useMemo, useState } from 'react';
import type { Flyer, Hat } from '../../engine/lallipall';
import type { OnField, Portraits } from './act';

/**
 * Pictures of those who can be thrown, taken on the field one at a time, so that the game does not stand
 * still for them. Each is taken once, and Lallipall's again with another hat.
 */
export function usePortraits(
  { fieldRef, made, flyers, hat }: Pick<OnField, 'fieldRef' | 'made' | 'flyers' | 'hat'>,
  off: boolean,
): Portraits {
  const [taken, setTaken] = useState<Readonly<Record<string, string>>>({});
  const next = flyers.find((who) => !taken[pictureOf(who, hat)]);
  // Alone he is not chosen, so nobody's picture is needed.
  const isNeeded = !off && made > 0 && flyers.length > 1;
  useEffect(() => {
    if (!isNeeded || !next) return;
    const timer = setTimeout(() => {
      const picture = fieldRef.current?.portrait(next, hat);
      if (picture) setTaken((old) => ({ ...old, [pictureOf(next, hat)]: picture }));
    }, 0);
    return () => clearTimeout(timer);
  }, [fieldRef, made, isNeeded, next, hat]);
  return useMemo(
    () => Object.fromEntries(flyers.map((who) => [who, taken[pictureOf(who, hat)]])),
    [flyers, taken, hat],
  );
}
const pictureOf = (who: Flyer, hat: Hat): string => (who === 'lalli' ? `lalli ${hat}` : who);

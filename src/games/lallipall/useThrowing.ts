/** How he is thrown, the same in all that is played: what the pad tells goes to the field. */
import { useState } from 'react';
import { playSound } from '../../engine/audio';
import type { OnField } from './act';
import { callHim } from './sounds';
import type { Aim, Throw } from './stage/sim';

interface Thrower extends Pick<OnField, 'fieldRef' | 'soundEnabled'> {
  change: (next: { phase?: 'fly'; throws: readonly Throw[] }) => void;
  onLaunched?: () => void;
}

export function useThrowing({ fieldRef, soundEnabled, change, onLaunched }: Thrower) {
  const [held, setHeld] = useState(false);
  const onAim = (aim: Aim | null) => {
    setHeld(aim !== null);
    fieldRef.current?.setAim(aim);
  };
  const onLaunch = () => {
    setHeld(false);
    const field = fieldRef.current;
    // Only the first throw of a track is called out: at every one, or at a bounce, his name wears thin.
    const isFirst = field?.made().length === 0;
    if (!field?.launch()) return;
    onLaunched?.();
    change({ phase: 'fly', throws: field.made() });
    playSound('puff', soundEnabled);
    if (isFirst) callHim(soundEnabled, field.flyer());
  };
  const onTap = () => {
    const field = fieldRef.current;
    if (field?.tap()) change({ throws: field.made() });
  };
  return { held, pad: { onAim, onLaunch, onTap } };
}

/** How he is thrown, the same in all that is played: what `Pad` tells goes to the field. */
import { useState } from 'react';
import { playSound } from '../../engine/audio';
import type { OnField } from './act';
import { withAgain, withTap } from './play';
import { callHim } from './sounds';
import type { Aim, Throw } from './stage/sim';

interface Thrower extends Pick<OnField, 'fieldRef' | 'soundEnabled'> {
  /** The throws made by now. */
  made: () => readonly Throw[];
  change: (next: { phase?: 'fly'; throws: readonly Throw[] }) => void;
  onLaunched?: () => void;
}

export function useThrowing({ fieldRef, soundEnabled, made, change, onLaunched }: Thrower) {
  const [held, setHeld] = useState(false);
  const onAim = (aim: Aim | null) => {
    setHeld(aim !== null);
    fieldRef.current?.setAim(aim);
  };
  const onLaunch = () => {
    setHeld(false);
    const launched = fieldRef.current?.launch();
    if (!launched) return;
    onLaunched?.();
    const { aim, at } = launched;
    const throws = at === null ? [...made(), { aim, taps: [] }] : withAgain(made(), { at, aim });
    change({ phase: 'fly', throws });
    playSound('puff', soundEnabled);
    callHim(soundEnabled);
  };
  const onTap = () => {
    const at = fieldRef.current?.tap() ?? null;
    if (at !== null) change({ throws: withTap(made(), at) });
  };
  return { held, pad: { onAim, onLaunch, onTap } };
}

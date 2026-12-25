/** How he is thrown, the same in the round and in the game for two: what `Pad` tells goes to the field. */
import { useState } from 'react';
import { playSound } from '../../engine/audio';
import type { OnField } from './act';
import { withJump } from './play';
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
    const aim = fieldRef.current?.launch();
    if (!aim) return;
    onLaunched?.();
    change({ phase: 'fly', throws: [...made(), { aim, jumps: [] }] });
    playSound('puff', soundEnabled);
    callHim(soundEnabled);
  };
  const onTap = () => {
    const at = fieldRef.current?.jump() ?? null;
    if (at !== null) change({ throws: withJump(made(), at) });
  };
  return { held, pad: { onAim, onLaunch, onTap } };
}

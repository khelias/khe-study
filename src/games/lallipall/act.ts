/** What is played on the field, one at a time: each hears the physics and moves with the clock. */
import { useLayoutEffect } from 'react';
import type { Hat } from '../../engine/lallipall';
import type { Field, FieldListener } from './stage/field';

export interface Act extends Partial<FieldListener> {
  onFrame?: (dt: number) => void;
}

export interface OnField {
  fieldRef: React.RefObject<Field | null>;
  actRef: React.RefObject<Act | null>;
  /** Another number means another field, on which everything has to be laid again. */
  made: number;
  paused: boolean;
  calm: boolean;
  soundEnabled: boolean;
  hat: Hat;
}

/** Takes the field over for as long as the caller is there. */
export function useAct(actRef: OnField['actRef'], act: Act): void {
  useLayoutEffect(() => {
    actRef.current = act;
  });
  useLayoutEffect(
    () => () => {
      actRef.current = null;
    },
    [actRef],
  );
}

/** What every play on the field shares: how the field is laid, and what it makes of what it hears. */
import { useEffect, useRef } from 'react';
import { playSound } from '../../engine/audio';
import type { Act, OnField } from './act';
import { waitingFor, type Flight } from './play';
import { playEvent } from './sounds';
import type { Field } from './stage/field';
import type { SimEvent, Throw } from './stage/sim';

type Change = (next: { phase?: Flight; left?: number; throws?: readonly Throw[] }) => void;

interface Laying extends Pick<OnField, 'fieldRef' | 'made'> {
  /** Another one lays it anew. */
  again?: number;
  /** Lays the track by the throws made on it; how many crates still stand. */
  lay: (field: Field) => number;
  change: Change;
  onLaid: (left: number) => void;
}

/** Lays the field at the start and when it had to be made anew; the function returned does it at once. */
export function useLaying({ fieldRef, made, again = 0, lay, change, onLaid }: Laying): () => void {
  const layRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    layRef.current = () => {
      const field = fieldRef.current;
      if (!field) return;
      const left = lay(field);
      // A throw left while an animal had him goes on right there.
      if (field.waits()) change({ phase: waitingFor(field.waits()), left });
      else onLaid(left);
    };
  });
  useEffect(() => {
    layRef.current();
  }, [made, again]);
  return () => layRef.current();
}

/** What the child has done in the air besides a tap. */
const DONE: readonly SimEvent['what'][] = ['float', 'steer', 'dart'];

export const useHeard = (fieldRef: OnField['fieldRef'], soundEnabled: boolean, change: Change) =>
  ({
    onEvent: (event) => {
      const field = fieldRef.current;
      playEvent(event, soundEnabled, field?.flyer() ?? 'lalli');
      if (event.what === 'gone') change({ left: event.left });
      if (field && DONE.includes(event.what)) change({ throws: field.made() });
    },
    onWaits: (waits) => change({ phase: waitingFor(waits) }),
    onStill: (left) => {
      change({ phase: 'back', left });
      playSound('hop', soundEnabled);
    },
  }) satisfies Act;

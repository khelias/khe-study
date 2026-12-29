/**
 * The field to touch, for whoever is thrown. While a friend is in the air a touch does at once what that
 * one alone can, a finger that stays steers Liisu, and with the time stopped it shows Muki where to go.
 */
import React, { useEffect, useRef } from 'react';
import type { Flyer } from '../../engine/lallipall';
import { Pad } from './Pad';
import { isAimed } from './play';
import type { Field } from './stage/field';
import { useFieldKeys } from './useFieldKeys';
import type { useThrowing } from './useThrowing';

interface ThrowPadProps {
  text: { field: string; friends: { field: string } };
  fieldRef: React.RefObject<Field | null>;
  phase: string;
  who: Flyer;
  off: boolean;
  pad: ReturnType<typeof useThrowing>['pad'];
}

export const ThrowPad: React.FC<ThrowPadProps> = ({ text, phase, who, pad, fieldRef, off }) =>
  who !== 'lalli' && (phase === 'fly' || phase === 'point') ? (
    <FlightPad
      label={text.friends.field}
      fieldRef={fieldRef}
      off={off}
      points={phase === 'point'}
      steers={who === 'liisu'}
      onTap={pad.onTap}
    />
  ) : (
    <Pad label={text.field} off={off} aims={isAimed(phase)} {...pad} />
  );

interface FlightPadProps extends Pick<ThrowPadProps, 'fieldRef' | 'off'> {
  label: string;
  /** The time stands still, and he waits to be shown where to go. */
  points: boolean;
  /** She is steered by a finger that stays. */
  steers: boolean;
  onTap: () => void;
}
/** Pixels a finger that has stopped the time moves before it shows a way, and an arrow key moves the place shown. */
const SHOWS = 16;
const KEY_MOVES = 24;
const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const FlightPad: React.FC<FlightPadProps> = ({ label, fieldRef, off, points, steers, onTap }) => {
  /** The finger, where it went down, and that it shows the way: at once when the time stood still by then. */
  const held = useRef<{ id: number; x: number; y: number; shows: boolean } | null>(null);
  /** The place shown by the keys, and the key that steers. */
  const spot = useRef<{ x: number; y: number } | null>(null);
  const key = useRef<string | null>(null);

  const show = (by: readonly [number, number]) => {
    const field = fieldRef.current;
    const crate = field?.crates()[0];
    const from = spot.current ?? (crate && field.locate(crate));
    if (!from) return;
    spot.current = { x: from.x + by[0] * KEY_MOVES, y: from.y + by[1] * KEY_MOVES };
    field?.show(spot.current);
  };
  const press = (event: KeyboardEvent): boolean => {
    const arrow = ARROWS[event.key];
    const isGo = event.key === ' ' || event.key === 'Enter';
    if (off || (!arrow && !isGo)) return false;
    if (points) {
      if (arrow) show(arrow);
      else if (!event.repeat) {
        // The first crate, for one who has not looked for another.
        if (!spot.current) show([0, 0]);
        fieldRef.current?.go();
      }
    } else if (event.repeat) return true;
    else if (steers) {
      key.current = event.key;
      fieldRef.current?.lean(arrow?.[0] ?? 0);
    } else if (isGo) onTap();
    return true;
  };
  useFieldKeys(press, (event) => {
    if (event.key !== key.current) return;
    key.current = null;
    fieldRef.current?.lean(null);
  });
  // What was held is let go of once a sheet has come over it, or she is no longer in the air.
  useEffect(() => {
    if (off) return;
    const field = fieldRef;
    return () => {
      held.current = null;
      key.current = null;
      field.current?.steer(null);
      field.current?.show(null);
    };
  }, [fieldRef, off]);

  const at = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const lift = (event: React.PointerEvent, cancelled: boolean) => {
    if (held.current?.id !== event.pointerId) return;
    const { shows } = held.current;
    held.current = null;
    const field = fieldRef.current;
    if (steers) field?.steer(null);
    if (!shows) return;
    if (cancelled) field?.show(null);
    else field?.go();
  };
  return (
    <>
      {points && <div className="lalli-stopped" aria-hidden />}
      <div
        role="application"
        aria-label={label}
        tabIndex={0}
        data-testid="lalli-flight-pad"
        className="lalli-pad absolute inset-0"
        onPointerDown={(event) => {
          if (off || held.current) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          const { x, y } = at(event);
          held.current = { id: event.pointerId, x, y, shows: points };
          if (points) fieldRef.current?.show({ x, y });
          else if (steers) fieldRef.current?.steer(x);
          else onTap();
        }}
        onPointerMove={(event) => {
          // A finger that was down before she could be steered.
          if (steers && !off && !held.current && event.buttons > 0) {
            event.currentTarget.setPointerCapture(event.pointerId);
            held.current = { id: event.pointerId, ...at(event), shows: false };
          }
          const from = held.current;
          if (from?.id !== event.pointerId) return;
          const { x, y } = at(event);
          if (steers) return fieldRef.current?.steer(x);
          if (!points) return;
          from.shows ||= Math.hypot(x - from.x, y - from.y) > SHOWS;
          if (from.shows) fieldRef.current?.show({ x, y });
        }}
        onPointerUp={(event) => lift(event, false)}
        onPointerCancel={(event) => lift(event, true)}
      />
    </>
  );
};

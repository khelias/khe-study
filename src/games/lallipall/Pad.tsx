/** The whole field is one thing to touch: a finger pulls him back and lets him go, and a tap makes him jump. */
import React, { useEffect, useRef } from 'react';
import { aimedBy, pullOf } from './pull';
import type { Aim } from './stage/sim';

interface PadProps {
  label: string;
  /** He can be aimed now; else a touch is a tap. */
  aims: boolean;
  off: boolean;
  onAim: (aim: Aim | null) => void;
  onLaunch: () => void;
  onTap: () => void;
}

export const Pad: React.FC<PadProps> = ({ label, aims, off, onAim, onLaunch, onTap }) => {
  const held = useRef<{ id: number; x: number; y: number } | null>(null);
  const aim = useRef<Aim | null>(null);
  const setAim = (next: Aim | null) => {
    aim.current = next;
    onAim(next);
  };
  const letGo = () => {
    if (!aim.current) return;
    aim.current = null;
    onLaunch();
  };

  const keysRef = useRef<(event: KeyboardEvent) => boolean>(() => false);
  useEffect(() => {
    keysRef.current = (event) => {
      if (off) return false;
      if (event.key === ' ' || event.key === 'Enter') {
        if (aims) letGo();
        else if (!event.repeat) onTap();
        return true;
      }
      const next = aims ? aimedBy(event.key, aim.current) : null;
      if (next) setAim(next);
      return next !== null;
    };
  });
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const on = event.target instanceof Element ? event.target : null;
      if (on?.closest('[role="dialog"], button')) return;
      if (keysRef.current(event)) event.preventDefault();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, []);
  // A pull that a sheet has come over is let go of without a throw.
  const cancelRef = useRef(setAim);
  useEffect(() => {
    cancelRef.current = setAim;
  });
  useEffect(() => {
    if (aims && !off) return;
    held.current = null;
    if (aim.current) cancelRef.current(null);
  }, [aims, off]);

  return (
    <div
      role="application"
      aria-label={label}
      tabIndex={0}
      data-testid="lalli-pad"
      className="lalli-pad absolute inset-0"
      onPointerDown={(event) => {
        if (off || held.current) return;
        if (!aims) return onTap();
        held.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const from = held.current;
        if (from?.id !== event.pointerId) return;
        setAim(pullOf(event.clientX - from.x, event.clientY - from.y, window.innerHeight));
      }}
      onPointerUp={(event) => {
        if (held.current?.id !== event.pointerId) return;
        held.current = null;
        letGo();
      }}
      onPointerCancel={(event) => {
        if (held.current?.id !== event.pointerId) return;
        held.current = null;
        setAim(null);
      }}
    />
  );
};

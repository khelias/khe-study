/**
 * A piece drawn as a strip of frames (`art/alive.py`), so that it blinks, looks round, sings or walks.
 * One clock turns the frames of every piece on the screen past React; while the game is paused, or
 * for whoever asks for less motion, they stand still.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { frameAt, type Act } from '../../engine/alive';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useHeld } from './held';

const TICK = 40;
const players = new Set<(ms: number) => void>();
let clock: ReturnType<typeof setInterval> | undefined;
let pieces = 0;

/** One clock for them all, slower than the screen, as ten pieces need no frame of their own each. Calls `turn` with the milliseconds since the last time, while the page is seen. */
function join(turn: (ms: number) => void): () => void {
  players.add(turn);
  if (!clock) {
    let last = performance.now();
    clock = setInterval(() => {
      const now = performance.now();
      const ms = Math.min(now - last, TICK * 4);
      last = now;
      if (!document.hidden) players.forEach((player) => player(ms));
    }, TICK);
  }
  return () => {
    players.delete(turn);
    if (players.size > 0) return;
    clearInterval(clock);
    clock = undefined;
  };
}

interface AliveProps {
  url: string;
  frames: number;
  act?: Act;
  className?: string;
  style?: React.CSSProperties;
  onAnimationEnd?: () => void;
}

export const Alive: React.FC<AliveProps> = ({
  url,
  frames,
  act = 'idle',
  className = '',
  style,
  onAnimationEnd,
}) => {
  const strip = useRef<HTMLSpanElement>(null);
  const [seed] = useState(() => ++pieces);
  const held = useHeld();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const still = held || calm || act === 'stand' || act === 'sleep';
  /** One that only blinks may hold on to something, as the squirrel does to Kaalud's rope. */
  const breathes = act !== 'stand' && frames > 2;
  const timeRef = useRef(0);

  useLayoutEffect(() => {
    timeRef.current = 0;
  }, [act, url]);

  useLayoutEffect(() => {
    let shown = -1;
    const show = (frame: number) => {
      if (frame === shown || !strip.current) return;
      shown = frame;
      strip.current.style.backgroundPositionX = `${(frame / Math.max(1, frames - 1)) * 100}%`;
      strip.current.dataset.frame = String(frame);
    };
    show(frameAt(frames, calm && act !== 'sleep' ? 'stand' : act, seed, timeRef.current));
    if (still) return;
    return join((ms) => {
      timeRef.current += ms;
      show(frameAt(frames, act, seed, timeRef.current));
    });
  }, [act, calm, frames, seed, still, url]);

  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute ${className}`}
      style={style}
      onAnimationEnd={(event) => event.target === event.currentTarget && onAnimationEnd?.()}
    >
      <span
        ref={strip}
        className={`block h-full w-full ${breathes ? 'alive' : ''}`}
        style={{
          backgroundImage: `url(${url})`,
          backgroundSize: `${frames * 100}% 100%`,
          animationDelay: `${-(seed % 7) * 0.5}s`,
        }}
      />
    </span>
  );
};

/**
 * A piece drawn as frames in one picture (`art/joints.py`), so that it blinks, looks round, calls or
 * walks. One clock turns the frames of every piece on the screen past React; while the game is paused, or
 * for whoever asks for less motion, they stand still.
 *
 * One that goes is moved by its game, and its feet follow: each tick asks how far it has come on the screen, and turns
 * the stride by as much, so that no foot slides (`stridesOf`).
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  cellOf,
  frameAt,
  goesBy,
  goingAt,
  heldAt,
  isHeld,
  risingAt,
  stridesOf,
  type Act,
  type Strip,
} from '../../engine/alive';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useHeld } from './held';
import { fetchPictures } from './pictureSet';

const TICK = 40;
/** One that has not come anywhere for so long goes where it stands, as over ground that slides past it. */
const IN_PLACE = 200;
/** Longer than this no piece waits for its next picture. */
const PATIENCE = 400;
/** What a piece does at a tick: it looks where it is, and returns how to show it, so that the page is measured once. */
type Turn = (ms: number) => () => void;
const players = new Set<Turn>();
let clock: ReturnType<typeof setInterval> | undefined;
let pieces = 0;

/** One clock for them all, slower than the screen, as ten pieces need no frame of their own each. Calls `turn` with the milliseconds since the last time, while the page is seen. */
function join(turn: Turn): () => void {
  players.add(turn);
  if (!clock) {
    let last = performance.now();
    clock = setInterval(() => {
      const now = performance.now();
      const ms = Math.min(now - last, TICK * 4);
      last = now;
      if (document.hidden) return;
      const shows = [...players].map((player) => player(ms));
      for (const show of shows) show();
    }, TICK);
  }
  return () => {
    players.delete(turn);
    if (players.size > 0) return;
    clearInterval(clock);
    clock = undefined;
  };
}

interface Picture {
  url: string;
  strip: Strip;
  /** What it does in this picture: while the next one is on its way, the old one goes on with its own. */
  act?: Act;
  style?: React.CSSProperties;
}

interface AliveProps extends Picture {
  /** When it changes, the act begins anew. */
  again?: number | undefined;
  className?: string;
  onAnimationEnd?: () => void;
}

/** Until it is decoded, or has failed, or a while has gone by. */
function whole(url: string): Promise<unknown> {
  const [image] = fetchPictures([url]);
  // happy-dom has no decode()
  if (!image?.decode) return Promise.resolve();
  const patience = new Promise((go) => setTimeout(go, PATIENCE));
  return Promise.race([image.decode().catch(() => undefined), patience]);
}

/**
 * The picture to show: a new one waits until it is decoded, or the piece would be gone for a moment, and one that has
 * walked sits down first. `leaves` is true while the old one does that, and `sat` says that it has.
 */
function useNext(next: Picture, calm: boolean) {
  const [shown, setShown] = useState({ ...next, rose: false });
  const [leaves, setLeaves] = useState(false);
  const { url } = next;
  const nextRef = useRef(next);
  const shownRef = useRef(shown);
  /** The shown one as it was given last, as it may have been moved since it was put up. */
  const givenRef = useRef(next);
  useLayoutEffect(() => {
    nextRef.current = next;
    shownRef.current = shown;
    if (shown.url === next.url) givenRef.current = next;
  });
  useLayoutEffect(() => {
    if (givenRef.current.url !== url) setShown((old) => ({ ...old, ...givenRef.current }));
  }, [url]);
  const sat = useCallback(() => {
    setLeaves(false);
    // One that turns about on its way is up already.
    setShown((old) => ({ ...nextRef.current, rose: !goesBy(old.strip) }));
  }, []);
  useEffect(() => {
    const old = shownRef.current;
    if (old.url === url) return;
    let gone = false;
    void whole(url).then(() => {
      if (gone) return;
      const sitsDown = goesBy(old.strip) && !goesBy(nextRef.current.strip) && old.strip.rises;
      if (sitsDown && !calm) setLeaves(true);
      else sat();
    });
    return () => {
      gone = true;
      setLeaves(false);
    };
  }, [url, calm, sat]);
  // The same picture may stand elsewhere, or larger.
  const picture = shown.url === url ? { ...next, rose: shown.rose } : shown;
  return { ...picture, leaves: leaves && shown.url !== url, sat };
}

export const Alive: React.FC<AliveProps> = ({ again, className = '', onAnimationEnd, ...next }) => {
  const cell = useRef<HTMLSpanElement>(null);
  const [seed] = useState(() => ++pieces);
  const held = useHeld();
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const { url, strip, act = 'idle', style, leaves, rose, sat } = useNext(next, calm);
  const walks = goesBy(strip);
  const goes = walks && !calm && (leaves || act !== 'stand');
  const still = held || calm || (isHeld(act) && !goes);
  const breathes = act !== 'stand' && !walks;
  const timeRef = useRef(0);
  const wayRef = useRef<{
    x: number;
    y: number;
    strides: number;
    idle: number;
    own: number;
  } | null>(null);

  useLayoutEffect(() => {
    timeRef.current = 0;
    wayRef.current = null;
  }, [act, again, url, leaves]);

  useLayoutEffect(() => {
    let shown = -1;
    const show = (frame: number) => {
      if (frame === shown || !cell.current) return;
      shown = frame;
      const { column, row, across, down } = cellOf(strip, frame);
      cell.current.style.backgroundPosition = `${(column / Math.max(1, across - 1)) * 100}% ${(row / Math.max(1, down - 1)) * 100}%`;
      cell.current.dataset.frame = String(frame);
    };
    /** Null when it has sat down. */
    const go = (ms: number): number | null => {
      const rising = leaves || rose ? risingAt(strip, timeRef.current, leaves) : null;
      if (rising !== null || leaves) return rising;
      const box = cell.current?.getBoundingClientRect();
      const { left: x = 0, top: y = 0, width = 0 } = box ?? {};
      const way = (wayRef.current ??= { x, y, strides: 0, idle: IN_PLACE, own: 0 });
      const came = Math.hypot(x - way.x, y - way.y);
      [way.x, way.y] = [x, y];
      way.idle = came > 0.05 ? 0 : way.idle + ms;
      if (strip.goes && strip.wide && way.idle < IN_PLACE)
        way.strides += stridesOf(came, (strip.goes * width) / strip.wide, ms);
      else way.own += ms;
      return goingAt(strip, way.own, way.strides);
    };
    const frame = (ms: number) =>
      goes
        ? go(ms)
        : calm && !isHeld(act)
          ? heldAt(strip, act)
          : frameAt(strip, act, seed, timeRef.current);
    show(frame(0) ?? 0);
    if (still) return;
    return join((ms) => {
      timeRef.current += ms;
      const now = frame(ms);
      return () => (now === null ? sat() : show(now));
    });
  }, [act, calm, goes, leaves, rose, sat, seed, still, strip, url]);

  const { across, down } = cellOf(strip, 0);
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute ${className}`}
      style={style}
      onAnimationEnd={(event) => event.target === event.currentTarget && onAnimationEnd?.()}
    >
      <span
        ref={cell}
        className={`block h-full w-full ${breathes ? 'alive' : ''}`}
        style={{
          backgroundImage: `url(${url})`,
          backgroundSize: `${across * 100}% ${down * 100}%`,
          animationDelay: `${-(seed % 7) * 0.5}s`,
        }}
      />
    </span>
  );
};

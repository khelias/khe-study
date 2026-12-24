/**
 * The first move of a game the child has not played, shown on its first task: a hand taps the thing
 * to tap, or takes it where it goes, and all the rest is dim, until the child touches the game. A view
 * marks the two places with `markFirst`; a game that shows its own first move (the owl) marks none.
 */
import React, { useEffect, useState } from 'react';
import { useGameStore } from '../stores/gameStore';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { Z_INDEX } from '../utils/zIndex';
import {
  FIRST_MOVE_ASKS,
  FIRST_MOVE_GOES_ON,
  FIRST_MOVE_MARK,
  useFirstMove,
  type End,
} from './markFirst';
import { clamp } from '../utils/clamp';
import HAND from './pictures/hand.webp';

/** Things come and go while the hand shows, so their places are read anew. */
const LOOK_MS = 200;
/** How large the hand is, and where in it the fingertip is. */
const SIZE = { width: 64, tipX: 0.42, tipY: 0.04 };

interface Way {
  x: number;
  y: number;
  dx: number;
  dy: number;
  /** The boxes of what is asked. */
  asks: { x: number; y: number; width: number; height: number }[];
}

const asked = (): Way['asks'] =>
  Array.from(document.querySelectorAll(`[${FIRST_MOVE_ASKS}]`), (element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    return {
      x: Math.round(x),
      y: Math.round(y),
      width: Math.round(width),
      height: Math.round(height),
    };
  });

const middleOf = (end: End) => {
  const box = document.querySelector(`[${FIRST_MOVE_MARK}="${end}"]`)?.getBoundingClientRect();
  return box && { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
};

const lookUp = (): Way | null => {
  const from = middleOf('from');
  const to = middleOf('to') ?? from;
  return from && to ? { ...from, dx: to.x - from.x, dy: to.y - from.y, asks: asked() } : null;
};

const same = (a: Way | null, b: Way | null) => JSON.stringify(a) === JSON.stringify(b);

export const FirstMove: React.FC<{ paused: boolean }> = ({ paused }) => {
  const shows = useFirstMove();
  const endFirstMove = usePlaySessionStore((state) => state.endFirstMove);
  const [way, setWay] = useState<Way | null>(null);
  const isSeen = shows && way !== null && !paused;

  useEffect(() => {
    if (!shows) return;
    const look = () =>
      setWay((before) => {
        const now = lookUp();
        return same(before, now) ? before : now;
      });
    const timer = setInterval(look, LOOK_MS);
    return () => clearInterval(timer);
  }, [shows]);

  // A touch before the hand has come, while the magpie shows a pair say, leaves it to come.
  useEffect(() => {
    if (!isSeen) return;
    const end = () => {
      if (document.querySelector(`[${FIRST_MOVE_GOES_ON}]`)) return;
      const { gameType } = usePlaySessionStore.getState();
      endFirstMove();
      if (gameType) useGameStore.getState().noteMoveShown(gameType);
    };
    const touched = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-stage]')) end();
    };
    // A game played by keys hears them on the window, with nothing in focus.
    const pressed = (event: KeyboardEvent) => {
      if (event.target === document.body && event.key !== 'Tab') end();
      else touched(event);
    };
    window.addEventListener('pointerdown', touched, true);
    window.addEventListener('keydown', pressed, true);
    return () => {
      window.removeEventListener('pointerdown', touched, true);
      window.removeEventListener('keydown', pressed, true);
    };
  }, [isSeen, endFirstMove]);

  if (!isSeen) return null;
  const { x, y, dx, dy, asks } = way;
  const goes = dx !== 0 || dy !== 0;
  const size = sizeOnScreen();
  return (
    <div
      aria-hidden
      data-testid="first-move"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{ zIndex: Z_INDEX.HINTS }}
    >
      <Spotlight
        size={size}
        asks={asks}
        ends={
          goes
            ? [
                { x, y },
                { x: x + dx, y: y + dy },
              ]
            : [{ x, y }]
        }
      />
      {goes && (
        <svg className="absolute inset-0 h-full w-full">
          {['first-move-edge', 'first-move-way'].map((name) => (
            <line key={name} className={name} x1={x} y1={y} x2={x + dx} y2={y + dy} />
          ))}
        </svg>
      )}
      <div
        key={`${x} ${y} ${dx} ${dy}`}
        className={`absolute ${goes ? 'first-move-goes' : 'first-move-taps'}`}
        style={{ left: x, top: y, '--dx': `${dx}px`, '--dy': `${dy}px` } as React.CSSProperties}
      >
        <div style={{ scale: size }}>
          {!goes && <span className="first-move-ring" />}
          <img
            src={HAND}
            alt=""
            width={SIZE.width}
            className="first-move-hand absolute max-w-none"
            style={{ left: -SIZE.width * SIZE.tipX, top: -SIZE.width * SIZE.tipY }}
          />
        </div>
      </div>
    </div>
  );
};

/** How far round an end stays bright. */
const LIT = 62;
/** Larger on a tablet, as what it points at is. */
const sizeOnScreen = (): number => clamp(Math.min(innerWidth, innerHeight) / 560, 1, 1.6);

/** Everything goes dim but what is asked, what the hand takes and where it takes it. */
const Spotlight: React.FC<{
  ends: readonly { x: number; y: number }[];
  asks: Way['asks'];
  size: number;
}> = ({ ends, asks, size }) => (
  <svg className="first-move-dim absolute inset-0 h-full w-full">
    <defs>
      <mask id="first-move-lit">
        <rect width="100%" height="100%" fill="white" />
        {asks.map((box, i) => (
          <rect key={i} {...box} rx={12} fill="black" />
        ))}
        {ends.map((end, i) => (
          <circle key={i} cx={end.x} cy={end.y} r={LIT * size} fill="black" />
        ))}
      </mask>
    </defs>
    <rect width="100%" height="100%" fill="var(--ink)" opacity={0.5} mask="url(#first-move-lit)" />
    {ends.map((end, i) => (
      <circle
        key={i}
        cx={end.x}
        cy={end.y}
        r={LIT * size}
        fill="none"
        stroke="var(--sun)"
        strokeWidth={5}
      />
    ))}
  </svg>
);

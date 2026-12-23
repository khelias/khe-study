/**
 * The first move of a game the child has not played, shown on its first task: a hand taps the thing
 * to tap, or takes it where it goes, until the child touches the game. A view marks the two places
 * with `markFirst`; a game that shows its own first move (the snake's finger, the owl) marks none.
 */
import React, { useEffect, useState } from 'react';
import { usePlaySessionStore } from '../stores/playSessionStore';
import { Z_INDEX } from '../utils/zIndex';
import { FIRST_MOVE_MARK, useFirstMove, type End } from './markFirst';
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
}

const middleOf = (end: End) => {
  const box = document.querySelector(`[${FIRST_MOVE_MARK}="${end}"]`)?.getBoundingClientRect();
  return box && { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
};

const lookUp = (): Way | null => {
  const from = middleOf('from');
  const to = middleOf('to') ?? from;
  return from && to ? { ...from, dx: to.x - from.x, dy: to.y - from.y } : null;
};

const same = (a: Way | null, b: Way | null) =>
  a === b || (!!a && !!b && a.x === b.x && a.y === b.y && a.dx === b.dx && a.dy === b.dy);

export const FirstMove: React.FC<{ paused: boolean }> = ({ paused }) => {
  const shows = useFirstMove();
  const endFirstMove = usePlaySessionStore((state) => state.endFirstMove);
  const [way, setWay] = useState<Way | null>(null);

  useEffect(() => {
    if (!shows) return;
    const look = () =>
      setWay((before) => {
        const now = lookUp();
        return same(before, now) ? before : now;
      });
    const timer = setInterval(look, LOOK_MS);
    const touched = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-stage]')) endFirstMove();
    };
    // A game played by keys hears them on the window, with nothing in focus.
    const pressed = (event: KeyboardEvent) => {
      if (event.target === document.body && event.key !== 'Tab') endFirstMove();
      else touched(event);
    };
    window.addEventListener('pointerdown', touched, true);
    window.addEventListener('keydown', pressed, true);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pointerdown', touched, true);
      window.removeEventListener('keydown', pressed, true);
    };
  }, [shows, endFirstMove]);

  if (!shows || !way || paused) return null;
  const { x, y, dx, dy } = way;
  const goes = dx !== 0 || dy !== 0;
  return (
    <div
      aria-hidden
      data-testid="first-move"
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{ zIndex: Z_INDEX.HINTS }}
    >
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
  );
};

/** The clock: its face, two hands that a finger or the arrow keys turn, and nothing else. */
import React, { useReducer, useRef } from 'react';
import { markFirst } from '../../components/markFirst';
import { handAngle, handUnder, angleOf, RIM, turned, type DayLayout, type Hand } from './layout';

const TICKS = Array.from({ length: 60 }, (_, i) => i);
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1);

/** A clock that shows a time and is not touched. */
export const SmallClock: React.FC<{ minutes: number; size: number }> = ({ minutes, size }) => (
  <span
    aria-hidden
    data-testid="day-goal"
    className="day-goal relative inline-block shrink-0"
    style={
      {
        width: size,
        height: size,
        '--hour': `${handAngle(minutes, 'hour')}deg`,
        '--minute': `${handAngle(minutes, 'minute')}deg`,
      } as React.CSSProperties
    }
  >
    <Face />
  </span>
);

const Face = React.memo(() => (
  <svg
    viewBox={`${-RIM} ${-RIM} ${2 * RIM} ${2 * RIM}`}
    aria-hidden
    className="day-dial pointer-events-none absolute inset-0"
  >
    <circle r={RIM} className="day-rim" />
    <circle r="98" className="day-face" />
    {TICKS.map((i) => (
      <line
        key={i}
        y1={i % 5 ? -90 : -87}
        y2="-94"
        strokeWidth={i % 5 ? 1 : 2.6}
        stroke="var(--ink)"
        transform={`rotate(${i * 6})`}
      />
    ))}
    {HOURS.map((n) => (
      <text
        key={n}
        x={Math.sin((n * Math.PI) / 6) * 73}
        y={-Math.cos((n * Math.PI) / 6) * 73 + 7}
        textAnchor="middle"
        fontSize="20"
        fill="var(--ink)"
        fontFamily="var(--display)"
      >
        {n}
      </text>
    ))}
    <g className="day-minute">
      <line y1="12" y2="-90" strokeWidth="4.5" strokeLinecap="round" />
      <circle cy="-91" r="7.5" />
    </g>
    <g className="day-hour">
      <line y1="8" y2="-46" strokeWidth="11" strokeLinecap="round" />
      <circle cy="-46" r="11" />
    </g>
    <circle r="8" fill="var(--ink)" />
  </svg>
));
Face.displayName = 'Face';

/** Where the running hands are to be when the child stops them. */
const PaleHands: React.FC<{ minutes: number }> = ({ minutes }) => (
  <svg
    viewBox={`${-RIM} ${-RIM} ${2 * RIM} ${2 * RIM}`}
    aria-hidden
    data-testid="day-waits"
    className="pointer-events-none absolute inset-0"
  >
    <g className="day-pale" strokeLinecap="round">
      <line y2="-88" strokeWidth="10" transform={`rotate(${handAngle(minutes, 'minute')})`} />
      <line y2="-46" strokeWidth="17" transform={`rotate(${handAngle(minutes, 'hour')})`} />
    </g>
  </svg>
);

interface DialProps {
  layout: DayLayout;
  /** The hands can be turned, or the running clock stopped. */
  use: 'turn' | 'stop';
  off: boolean;
  label: string;
  /** A time in words, for a screen reader. */
  says: (minutes: number) => string;
  time: React.RefObject<number>;
  step: number;
  /** Focused when it comes, for a child who plays by keys. */
  autoFocus: boolean;
  onTurn: (minutes: number) => void;
  onRest: () => void;
  onStop: () => void;
  /** The time to stop at, as pale hands to wait for. */
  waitsFor: number | null;
  /** The time the hand of the first move turns the hour hand toward. */
  firstTo: number | null;
}

/** Where the end of the hour hand is at an angle, in shares of the clock's own box. */
const endOfHour = (angle: number): React.CSSProperties => ({
  left: `${50 + (Math.sin((angle * Math.PI) / 180) * 46 * 50) / RIM}%`,
  top: `${50 - (Math.cos((angle * Math.PI) / 180) * 46 * 50) / RIM}%`,
});

const FirstTurn: React.FC<{ from: number; to: number }> = ({ from, to }) => (
  <>
    <span {...markFirst(true)} className="absolute" style={endOfHour(from)} />
    <span {...markFirst(true, 'to')} className="absolute" style={endOfHour(to)} />
  </>
);

export const Dial: React.FC<DialProps> = ({
  layout,
  use,
  off,
  label,
  says,
  time,
  step,
  autoFocus,
  onTurn,
  onRest,
  onStop,
  waitsFor,
  firstTo,
}) => {
  const { x, y, r } = layout.dial;
  const rim = (r * RIM) / 100;
  /** The finger that took a hand has it until it lets go; a palm beside it does nothing. */
  const heldRef = useRef<{ pointer: number; hand: Hand; angle: number } | null>(null);
  const [, hear] = useReducer((times: number) => times + 1, 0);

  /** Where a finger is from the clock's middle, in radii. */
  const finger = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return {
      x: (event.clientX - box.left - box.width / 2) / r,
      y: (event.clientY - box.top - box.height / 2) / r,
    };
  };
  const letGo = (event: React.PointerEvent) => {
    if (heldRef.current?.pointer !== event.pointerId) return;
    heldRef.current = null;
    onRest();
  };
  const press = (event: React.KeyboardEvent) => {
    const by = { ArrowRight: step, ArrowLeft: -step, ArrowUp: 60, ArrowDown: -60 }[event.key];
    if (by) {
      onTurn(by);
      hear();
    } else if (event.key === 'Enter' || event.key === ' ') onRest();
    else return;
    event.preventDefault();
  };

  const place = { left: x - rim, top: y - rim, width: 2 * rim, height: 2 * rim };
  const shared = {
    'data-testid': 'day-dial',
    'aria-label': label,
    'aria-disabled': off,
    className: 'absolute inset-0 rounded-full',
  };
  return (
    <div className="absolute z-30" style={place}>
      <Face />
      {waitsFor !== null && <PaleHands minutes={waitsFor} />}
      {firstTo !== null && <FirstTurn from={time.current / 2} to={firstTo / 2} />}
      {use === 'turn' ? (
        <div
          key="turn"
          {...shared}
          className={`${shared.className} touch-none ${off ? '' : 'cursor-grab'}`}
          role="slider"
          tabIndex={0}
          aria-valuemin={0}
          aria-valuemax={24 * 60}
          aria-valuenow={Math.round(time.current)}
          aria-valuetext={says(time.current)}
          onKeyDown={press}
          onPointerDown={(event) => {
            if (heldRef.current || event.button !== 0) return;
            const at = finger(event);
            heldRef.current = {
              pointer: event.pointerId,
              hand: handUnder(at, time.current),
              angle: angleOf(at),
            };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const held = heldRef.current;
            if (held?.pointer !== event.pointerId) return;
            const angle = angleOf(finger(event));
            onTurn(turned(held.hand, held.angle, angle));
            held.angle = angle;
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        />
      ) : (
        // The clock stops where the child presses it. Only a key's click counts: a finger let go
        // later would stop the next run.
        <button
          key="stop"
          type="button"
          autoFocus={autoFocus}
          {...shared}
          onPointerDown={onStop}
          onClick={(event) => event.detail === 0 && onStop()}
        />
      )}
    </div>
  );
};

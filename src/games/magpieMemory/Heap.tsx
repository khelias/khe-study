/** A heap of leaves, and what stands in its place once it is turned over. */
import React from 'react';
import { Animal } from '../../components/animals/Animal';
import { Leaves } from '../../components/animals/Leaves';
import { markFirst } from '../../components/markFirst';
import type { Point } from '../../components/oak/layout';
import { Picture } from '../../components/pictures/Picture';
import type { HiddenFace } from '../../engine/magpieMemory';
import { livingOf } from './pictures';

/** The board on the sign's post, from the ground under it, in units of its picture. */
const BOARD = { top: -133, wide: 138, high: 62, size: 0.78 };

/** About how wide a letter or a digit is, of its height. */
const wideOf = (sign: string) =>
  sign === ' ' ? 0.27 : /[\d+]/.test(sign) ? 0.58 : /[MW]/.test(sign) ? 0.9 : 0.72;
/** The text as large as the board takes. */
const fitting = (text: string) =>
  Math.min(
    BOARD.high * 0.86,
    (BOARD.wide * 0.9) / [...text].reduce((sum, sign) => sum + wideOf(sign), 0),
  );

/** What lies under a heap, standing at a point; `size` is a heap's. */
export const Face: React.FC<
  Point & { face: Pick<HiddenFace, 'kind' | 'text'>; size: number; sings?: boolean }
> = ({ face: { kind, text }, x, y, size, sings }) => {
  const living = kind === 'picture' ? livingOf(text) : undefined;
  if (living)
    return <Animal name={living} x={x} y={y} size={size} act={sings ? 'sing' : undefined} />;
  if (kind === 'picture') {
    const side = 78 * size;
    return (
      <span
        className="absolute grid place-items-center"
        style={{ left: x - side / 2, top: y - side * 0.92, width: side, height: side }}
      >
        <span
          className="duel-shade absolute rounded-[50%]"
          style={{ left: '14%', right: '8%', bottom: '-3%', height: '20%' }}
        />
        <Picture of={text} size={side} className="relative" />
      </span>
    );
  }
  const unit = size * BOARD.size;
  const foot = y + 10 * size;
  return (
    <>
      <Animal name="sign" x={x} y={foot} size={unit} />
      <span
        className="absolute grid place-items-center whitespace-nowrap font-bold leading-none text-ink"
        style={{
          left: x - (BOARD.wide / 2) * unit,
          top: foot + BOARD.top * unit,
          width: BOARD.wide * unit,
          height: BOARD.high * unit,
          fontSize: fitting(text) * unit,
        }}
      >
        {text}
      </span>
    </>
  );
};

export const Heap: React.FC<{
  at: Point;
  index: number;
  face: HiddenFace;
  label: string;
  cell: number;
  size: number;
  open: boolean;
  gone: boolean;
  /** On its way to whoever found it: from here, and how large it gets. */
  goes: (Point & { size: number }) | null;
  /** The hand shows a new child to turn this one over. */
  first: boolean;
  /** Another one is to be turned over after it. */
  goesOn: boolean;
  onTurn: () => void;
}> = ({ at, index, face, label, cell, size, open, gone, goes, first, goesOn, onTurn }) => {
  if (gone) return null;
  return (
    <div
      data-heap={index}
      className="absolute left-0 top-0"
      style={{ zIndex: (open ? 400 : 100) + Math.round(at.y / 10) }}
    >
      <span aria-hidden>
        {open ? (
          <>
            <span
              className={goes ? 'pair-goes absolute' : 'hide-pops absolute'}
              style={
                {
                  transformOrigin: `${at.x}px ${at.y}px`,
                  '--up': `${-0.2 * cell}px`,
                  ...(goes && {
                    '--dx': `${goes.x - at.x}px`,
                    '--dy': `${goes.y - at.y}px`,
                    '--to': goes.size,
                  }),
                } as React.CSSProperties
              }
            >
              <Face face={face} {...at} size={size} sings />
            </span>
            {!goes && <Leaves x={at.x} y={at.y - 20 * size} size={size * 0.8} />}
          </>
        ) : (
          <Animal name="heap" {...at} size={size} className="hide-pops" />
        )}
      </span>
      <button
        type="button"
        data-testid={`heap-${index}`}
        data-qa-pair={import.meta.env.DEV ? face.pair : undefined}
        aria-label={label}
        onClick={onTurn}
        {...markFirst(first, 'from', goesOn)}
        className="absolute rounded-lg"
        style={{
          left: at.x - cell * 0.48,
          top: at.y - cell * 0.6,
          width: cell * 0.96,
          height: cell * 0.94,
        }}
      />
    </div>
  );
};

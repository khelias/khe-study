/** Who can be put on the train, standing inside the rails: a tap or a drag to a car seats one. */
import React from 'react';
import { Animal } from '../../components/animals/Animal';
import { markFirst } from '../../components/markFirst';
import { useDrag } from '../../components/oak/useDrag';
import type { Singer } from '../../engine/songTrain';
import type { Cell } from './layout';

/** An animal's height and the ground under it, in units. */
const TALL = 100;

export const SingerButton: React.FC<{
  who: Singer;
  name: string;
  cell: Cell;
  /** The hand shows a new child to pick this one. */
  first: boolean;
  onPick: () => void;
  onDrop: (x: number, y: number) => void;
}> = ({ who, name, cell: { x, y, d }, first, onPick, onDrop }) => {
  const { drag, handlers, wasDrag } = useDrag(true, (dx, dy) => onDrop(x + dx, y + dy));
  return (
    <button
      type="button"
      data-testid="train-singer"
      data-qa-who={import.meta.env.DEV ? who : undefined}
      aria-label={name}
      onClick={() => {
        if (!wasDrag()) onPick();
      }}
      {...markFirst(first)}
      {...handlers}
      className="hide-pops absolute touch-none rounded-lg"
      style={{
        left: x - d / 2,
        top: y - d / 2,
        width: d,
        height: d,
        zIndex: drag ? 1200 : 1050,
        transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
      }}
    >
      <Animal name={who} x={d / 2} y={d * 0.9} size={d / TALL} />
    </button>
  );
};

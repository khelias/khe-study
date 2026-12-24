/** One thing the child picks from the near shore: a tap or a drag to the bridge takes it there. */
import React from 'react';
import { markFirst, markNudge } from '../../components/markFirst';
import { useDrag } from '../../components/oak/useDrag';
import type { HerdAnimal, Piece } from '../../engine/bridge';
import { ANIMAL, CART, type Cell } from './layout';
import { Beam, BridgePiece, Goer } from './Laid';

export type Kind = 'log' | 'stack' | 'jug' | 'animal' | 'cart';

interface PickProps {
  kind: Kind;
  piece: Piece & { who?: HerdAnimal };
  cell: Cell;
  text: string;
  label: string;
  /** It is on the bridge now. */
  taken: boolean;
  off: boolean;
  /** The hand shows a new child to pick this one. */
  first: boolean;
  /** Nothing more fits, so this one is to be taken back. */
  nudge: boolean;
  /** Above this it is dropped on the bridge. */
  shore: number;
  onPick: () => void;
}

export const Pick: React.FC<PickProps> = ({
  kind,
  piece,
  cell,
  text,
  label,
  taken,
  off,
  first,
  nudge,
  shore,
  onPick,
}) => {
  const { x, y, d, width, font } = cell;
  /** A finger finds a twig too. */
  const wide = Math.max(width, 56);
  const { drag, handlers, wasDrag } = useDrag(!off && !taken, (_dx, dy) => {
    if (y + dy < shore) onPick();
  });
  return (
    <button
      type="button"
      data-testid="bridge-piece"
      data-qa-size={import.meta.env.DEV ? piece.size : undefined}
      aria-label={label}
      aria-pressed={taken}
      aria-disabled={off}
      onClick={() => {
        if (!wasDrag()) onPick();
      }}
      {...handlers}
      {...markFirst(first)}
      {...markNudge(nudge)}
      className="absolute touch-none rounded-lg"
      style={{
        left: x - wide / 2,
        top: y - d / 2,
        width: wide,
        height: d,
        zIndex: drag ? 80 : 60,
        transform: drag ? `translate(${drag.dx}px, ${drag.dy}px)` : undefined,
      }}
    >
      <span aria-hidden className={`absolute inset-0 ${taken ? 'opacity-30' : ''}`}>
        {kind === 'log' ? (
          <Beam x={(wide - width) / 2} y={d * 0.04} width={width} thick={d * 0.48} />
        ) : (
          <Look kind={kind} piece={piece} d={d} />
        )}
      </span>
      <span
        aria-hidden
        className={`absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-2 font-bold leading-snug text-ink ${taken ? 'opacity-50' : ''}`}
        style={{
          fontSize: font ?? Math.min(20, Math.max(15, d * 0.17), (d * 1.75) / text.length),
        }}
      >
        {text}
      </span>
    </button>
  );
};

const Look: React.FC<{ kind: Exclude<Kind, 'log'>; piece: PickProps['piece']; d: number }> = ({
  kind,
  piece,
  d,
}) => {
  switch (kind) {
    case 'stack':
      return <BridgePiece name="stack" x={d * 0.47} y={d * 0.42} size={d / 118} />;
    case 'jug':
      return <BridgePiece name="jug" x={d * 0.46} y={d * 0.44} size={d / 104} />;
    case 'animal':
    case 'cart': {
      if (!piece.who) return null;
      const cart = kind === 'cart';
      const size = cart ? d / (ANIMAL.carted * CART.size) : (d * 0.86) / ANIMAL.height;
      return (
        <Goer
          who={piece.who}
          cart={cart}
          x={cart ? d - 40 * size * CART.size : d / 2}
          y={d * (cart ? 0.76 : 0.86)}
          size={size}
        />
      );
    }
  }
};

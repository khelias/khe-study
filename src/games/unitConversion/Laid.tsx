/** What of the bridge the child has laid, and the bridge that bends and breaks. */
import React from 'react';
import { Animal } from '../../components/animals/Animal';
import { FlatPiece, type FlatPieceProps } from '../../components/world/FlatPiece';
import type { HerdAnimal, Traveller } from '../../engine/bridge';
import { CART, FALL, falling, planksOf, type BridgeLayout } from './layout';
import { pieceBox, pieceUrl, type PieceName } from './pictures';

type Who = Traveller | HerdAnimal;

/** One of the bridge's pictures, standing at a point. */
export const BridgePiece: React.FC<Omit<FlatPieceProps, 'url' | 'box'> & { name: PieceName }> = ({
  name,
  ...at
}) => <FlatPiece url={pieceUrl(name)} box={pieceBox(name)} {...at} />;

/** Someone going right, with the cart it pulls. */
export const Goer: React.FC<{
  who: Who;
  cart?: boolean;
  walks?: boolean;
  sings?: boolean;
  x: number;
  y: number;
  size: number;
}> = ({ who, cart = false, walks = false, sings = false, x, y, size }) => {
  const small = size * CART.size;
  return (
    <>
      {cart && (
        <BridgePiece name="cart" x={x + CART.x * small} y={y - CART.up * small} size={small} />
      )}
      <Animal
        name={`${who}${walks ? '-walk' : ''}-right`}
        x={x}
        y={y}
        size={cart ? small : size}
        act={sings ? 'sing' : undefined}
      />
    </>
  );
};

interface BeamProps {
  x: number;
  y: number;
  width: number;
  thick: number;
  className?: string;
  style?: React.CSSProperties;
}

/** A log on its side, as long as it has to be: its ends keep their shape. */
export const Beam: React.FC<BeamProps> = ({ x, y, width, thick, className = '', style }) => {
  const end = Math.min(7, width / 3);
  return (
    <div
      className={`absolute ${className}`}
      style={{
        left: x,
        top: y,
        width,
        height: thick,
        border: 'solid transparent',
        borderWidth: `0 ${end}px`,
        borderImage: `url(${pieceUrl('log-side')}) 0 24 fill / 0 ${end}px stretch`,
        ...style,
      }}
    />
  );
};

/** The whole bridge of planks; `breaks` throws them into the river. */
export const Planks: React.FC<{ layout: BridgeLayout; deep: number; breaks?: boolean }> = ({
  layout,
  deep,
  breaks = false,
}) => {
  const { y, thick } = layout.deck;
  return planksOf(layout, deep).map((plank, i, all) => (
    <div
      key={i}
      className={`absolute left-0 top-0 ${breaks ? 'bridge-falls' : ''}`}
      style={{
        ...falling(layout, {
          after: FALL.load + Math.abs(i - all.length / 2) * 35,
          aside: ((i * 7) % 11) * 6 - 30,
          turn: ((i * 5) % 9) * 28 - 112,
        }),
        transformOrigin: `${plank.x + plank.width / 2}px ${y + plank.y}px`,
      }}
    >
      <Beam
        x={0}
        y={0}
        width={plank.width + 1.5}
        thick={thick * 0.8}
        className="bridge-bends"
        style={{
          transformOrigin: '0 0',
          transform: `translate(${plank.x}px, ${y + plank.y}px) rotate(${plank.turn}rad)`,
        }}
      />
    </div>
  ));
};

/** Where the drops of a splash fly. */
const DROPS = [
  [-92, -34, 12],
  [-66, -72, 9],
  [-44, -40, 14],
  [-26, -96, 10],
  [-8, -60, 13],
  [10, -104, 9],
  [26, -52, 12],
  [48, -84, 10],
  [70, -44, 13],
  [96, -28, 9],
] as const;

export const Splash: React.FC<{ x: number; y: number; size: number; after: number }> = ({
  x,
  y,
  size,
  after,
}) =>
  DROPS.map(([dx, dy, wide], i) => (
    <span
      key={i}
      aria-hidden
      className="drop-flies pointer-events-none absolute rounded-full bg-white"
      style={
        {
          left: x,
          top: y,
          width: wide * size,
          height: wide * size,
          '--dx': `${dx * size}px`,
          '--dy': `${dy * size}px`,
          animationDelay: `${after}ms`,
        } as React.CSSProperties
      }
    />
  ));

/** The trough's inside in its units: its sides, the floor, and how high the line to fill to is. */
const INSIDE = { left: -249, width: 498, floor: 46, line: 82, back: 14 };

/** The trough on the bridge, its water up to `share` of the line, and over the rim past it. */
export const Trough: React.FC<{ at: BridgeLayout['trough']; share: number }> = ({ at, share }) => {
  const { size } = at;
  const high = Math.min(1.12, share) * INSIDE.line * size;
  return (
    <>
      <BridgePiece name="trough" x={at.x} y={at.y} size={size} />
      <div
        className="trough-water absolute"
        style={{
          left: at.x + INSIDE.left * size,
          width: INSIDE.width * size,
          bottom: `calc(100% - ${at.y + INSIDE.floor * size}px)`,
          height: high,
        }}
      >
        {share > 0 && (
          <span
            className="trough-top absolute inset-x-0 bottom-full"
            style={{ height: INSIDE.back * size }}
          />
        )}
      </div>
      <span
        className="absolute bg-white"
        style={{
          left: at.x + INSIDE.left * size,
          width: INSIDE.width * size,
          top: at.y + (INSIDE.floor - INSIDE.line) * size,
          height: 2,
          opacity: 0.85,
        }}
      />
    </>
  );
};

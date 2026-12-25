import React from 'react';
import type { Act } from '../../engine/alive';
import { FlatPiece } from '../../components/world/FlatPiece';
import type { Drawing } from './pictures';

/** Air left over a picture in its box. */
const AIR = 0.94;

/** A drawing as large as a box allows, its body in the middle; its long shadow on the right fades out. */
export const Fitted: React.FC<{
  drawing: Drawing;
  width: number;
  height: number;
  /** All of it is shown, for one that lies to both sides. */
  whole?: boolean;
  act?: Act;
  className?: string;
}> = ({ drawing: { url, box }, width, height, whole = false, act, className = '' }) => {
  const [left = -1, top = -1, wide = 2, tall = 1] = box;
  const across = whole ? wide : -left * 2.2;
  const size = Math.min((width * AIR) / across, (height * AIR) / tall);
  const x = whole ? (width - wide * size) / 2 - left * size : width / 2;
  return (
    <span
      aria-hidden
      className={`relative block shrink-0 overflow-clip ${whole ? '' : 'forest-fades'} ${className}`}
      style={{ width, height }}
    >
      <FlatPiece url={url} box={box} x={x} y={height - (tall + top) * size} size={size} act={act} />
    </span>
  );
};

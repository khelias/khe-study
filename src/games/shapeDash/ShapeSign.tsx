import React from 'react';
import type { ShapeDashNamedShape } from '../../types/game';
import { PLATE } from './layout';
import { plateBox, plateUrl } from './pictures';

/** A plate's disc alone, for a row in the prompt; five of them fit on the smallest phone. */
export const ShapeSign: React.FC<{ shape: ShapeDashNamedShape['type'] }> = ({ shape }) => {
  const [, top = 0, width = 1] = plateBox(shape);
  // A half stands alone and shows the left one; the plates are the right ones.
  const half = shape.startsWith('half-');
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-full ${half ? 'size-12 -scale-x-100' : 'size-[clamp(20px,calc((100vw-200px)/6),30px)]'}`}
    >
      <img
        src={plateUrl(shape)}
        alt=""
        draggable={false}
        className="absolute left-0 w-full max-w-none"
        style={{ top: `${50 + ((PLATE.y + top) / width) * 100}%` }}
      />
    </span>
  );
};

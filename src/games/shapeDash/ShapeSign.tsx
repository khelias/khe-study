import React from 'react';
import type { ShapeDashShape } from '../../types/game';
import { PLATE } from './layout';
import { plateBox, plateUrl } from './pictures';

/** A plate's disc alone, for a row in the prompt; five of them fit on the smallest phone. */
export const ShapeSign: React.FC<{ shape: ShapeDashShape }> = ({ shape }) => {
  const [, top = 0, width = 1] = plateBox(shape);
  return (
    <span className="relative block size-[clamp(20px,calc((100vw-200px)/6),30px)] shrink-0 overflow-hidden rounded-full">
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

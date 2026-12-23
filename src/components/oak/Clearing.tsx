import React from 'react';
import { CLEARING } from './pictures';

/** The clearing behind everything, laid by `fitClearing`. */
export const Clearing: React.FC<{ left: number; top: number; scale: number }> = ({
  left,
  top,
  scale,
}) => (
  <img
    src={CLEARING.url}
    alt=""
    draggable={false}
    className="absolute left-0 top-0 max-w-none origin-top-left"
    style={{
      width: CLEARING.width,
      height: CLEARING.height,
      transform: `translate(${left}px, ${top}px) scale(${scale})`,
    }}
  />
);

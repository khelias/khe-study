/** The animals' tracks, seen from above and pressed into the ground. */
import React from 'react';
import type { ForestAnimal } from '../../engine/ownForest';
import { TRACKS, type Track } from './tracks';

/** One track, or the four feet of one leap, in the colour of the text around it. */
export const Print: React.FC<{
  animal: ForestAnimal | (string & {});
  /** Its shape, for one whose track is not among the pack's. */
  track?: Track;
  size: number | string;
  className?: string;
  style?: React.CSSProperties;
}> = ({ animal, track = TRACKS[animal as ForestAnimal], size, className = '', style }) => {
  if (!track) return null;
  return (
    <svg
      viewBox="0 -4 100 108"
      width={size}
      height={size}
      aria-hidden
      data-print={animal}
      className={`pointer-events-none shrink-0 overflow-visible ${className}`}
      style={style}
      fill="currentColor"
    >
      {track.faint?.map((d) => (
        <path key={d} d={d} opacity={0.35} />
      ))}
      {track.shapes?.map((d) => (
        <path key={d} d={d} />
      ))}
      {track.pads?.map(([x, y, rx, ry, turn = 0]) => (
        <ellipse
          key={`${x} ${y}`}
          cx={x}
          cy={y}
          rx={rx}
          ry={ry}
          transform={turn ? `rotate(${turn} ${x} ${y})` : undefined}
        />
      ))}
      {track.claws?.map(([x1, y1, x2, y2]) => (
        <line
          key={`${x1} ${y1}`}
          {...{ x1, y1, x2, y2 }}
          stroke="currentColor"
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
};

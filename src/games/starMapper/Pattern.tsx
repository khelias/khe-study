/** The figure's stars as they stand in the sky tonight, as a small picture of what to look for. */
import React from 'react';
import type { SkyFigure } from './sky/figure';
import { fitInto, homeOf, onStage, type Stage } from './sky/stage';

/** Any screen does, since only the shape is taken from it. */
const LOOK: Stage = { width: 600, height: 600, top: 0, middle: 300 };
const SIDE = 100;
const ROOM = { x: 14, y: 14, width: SIDE - 28, height: SIDE - 28 };

interface PatternProps {
  figure: SkyFigure;
  /** Without the lines it is harder to know again. */
  dotsOnly?: boolean;
  className?: string;
}

export const Pattern: React.FC<PatternProps> = ({ figure, dotsOnly = false, className = '' }) => {
  const at = onStage(homeOf(figure, LOOK), LOOK);
  const stars = figure.stars.map((star) => {
    const { x, y } = at(star);
    return [x, y] as const;
  });
  const points = stars.map(fitInto(stars, ROOM));
  return (
    <svg viewBox={`0 0 ${SIDE} ${SIDE}`} aria-hidden className={`star-pattern ${className}`}>
      {!dotsOnly &&
        figure.lines.map(([a, b]) => (
          <line
            key={`${a}-${b}`}
            x1={points[a]![0]}
            y1={points[a]![1]}
            x2={points[b]![0]}
            y2={points[b]![1]}
          />
        ))}
      {points.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={5.5} />
      ))}
    </svg>
  );
};

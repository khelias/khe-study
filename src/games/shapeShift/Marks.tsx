/** The eyes, the smile and the rest that a finished figure gets. */
import React from 'react';
import type { FigureItem } from '../../curriculum/packs/geometry/figures';
import type { Grid } from '../../engine/blocks';
import type { BlockTask } from '../../types/game';

/** The marks are placed on the figure as it is; the one that was built may be its mirror image, or on its side. */
const TURNS: Record<BlockTask['look'], (grid: Grid) => string | undefined> = {
  same: () => undefined,
  mirror: ({ width }) => `matrix(-1 0 0 1 ${width} 0)`,
  side: ({ width }) => `matrix(0 1 -1 0 ${width} 0)`,
};

export const Marks: React.FC<{
  figure: FigureItem;
  look: BlockTask['look'];
  grid: Grid;
  cell: number;
}> = ({ figure, look, grid, cell }) => (
  <svg
    aria-hidden
    className="blocks-marks"
    width={grid.width * cell}
    height={grid.height * cell}
    viewBox={`0 0 ${grid.width} ${grid.height}`}
  >
    <g transform={TURNS[look](grid)}>
      {figure.marks.map((mark, i) =>
        mark.kind === 'eye' ? (
          <g key={i} className="blocks-eye">
            <circle cx={mark.x} cy={mark.y} r={0.17} className="blocks-white" />
            <circle cx={mark.x} cy={mark.y + 0.01} r={0.1} className="blocks-ink" />
            <circle cx={mark.x - 0.035} cy={mark.y - 0.035} r={0.035} className="blocks-white" />
          </g>
        ) : mark.kind === 'line' ? (
          <path key={i} d={mark.path} className="blocks-line" />
        ) : (
          <path key={i} d={mark.path} className={`paint-${mark.paint ?? 'white'}`} />
        ),
      )}
    </g>
  </svg>
);

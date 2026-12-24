/**
 * A painted block seen from above, in the light of the lit world: its edges are cut at a slant, and each
 * is lighter or darker by the way it looks. Drawn here and not in Blender, since a block that turns
 * needs its light anew.
 */
import React from 'react';
import type { Paint } from '../../curriculum/packs/geometry/figures';
import { drawingOf, type Turned } from '../../engine/blocks';

/** How wide the slant is, in cells, and where the light comes from. */
const SLANT = 0.09;
const LIGHT = { x: -0.5, y: -0.86 };

type Point = readonly [number, number];
const pointsOf = (points: readonly Point[]): string =>
  points.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ');

/** Into the block from an edge that goes clockwise round it. */
function inwards([ax, ay]: Point, [bx, by]: Point): Point {
  const long = Math.hypot(bx - ax, by - ay);
  return [-(by - ay) / long, (bx - ax) / long];
}

/** The edges' slants, each with how much light falls on it, from -1 to 1. */
function slantsOf(points: readonly Point[]) {
  const next = (i: number, by = 1) => points[(i + by + points.length) % points.length]!;
  const inner = points.map((point, i): Point => {
    const [ax, ay] = inwards(next(i, -1), point);
    const [bx, by] = inwards(point, next(i));
    const far = SLANT / (1 + ax * bx + ay * by);
    return [point[0] + (ax + bx) * far, point[1] + (ay + by) * far];
  });
  return points.map((point, i) => {
    const [x, y] = inwards(point, next(i));
    return {
      shape: pointsOf([point, next(i), inner[(i + 1) % points.length]!, inner[i]!]),
      light: -(x * LIGHT.x + y * LIGHT.y),
    };
  });
}

/** A block in its box, `size` pixels a cell. */
export const BlockPicture: React.FC<{ block: Turned; paint: Paint; size: number }> = ({
  block,
  paint,
  size,
}) => {
  const { width, height, points } = drawingOf(block);
  return (
    <svg
      aria-hidden
      width={width * size}
      height={height * size}
      viewBox={`0 0 ${width} ${height}`}
      className="pointer-events-none block overflow-visible"
    >
      <polygon points={pointsOf(points)} className={`paint-${paint}`} />
      {slantsOf(points).map(({ shape, light }, i) => (
        <polygon
          key={i}
          points={shape}
          className={light > 0 ? 'block-lit' : 'block-dark'}
          style={{ opacity: Math.abs(light) * 0.45 }}
        />
      ))}
    </svg>
  );
};

/** The shadow a block is to fill, a little larger than it, so that no gap shows between two. */
export const BlockShade: React.FC<{ block: Turned; size: number; lines: boolean }> = ({
  block,
  size,
  lines,
}) => {
  const { width, height, points } = drawingOf(block);
  return (
    <svg
      aria-hidden
      width={width * size}
      height={height * size}
      viewBox={`0 0 ${width} ${height}`}
      className="block overflow-visible"
    >
      <polygon points={pointsOf(points)} className={`block-shade ${lines ? 'block-lines' : ''}`} />
    </svg>
  );
};

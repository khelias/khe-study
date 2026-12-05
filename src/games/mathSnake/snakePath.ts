import { sameCell } from '../../engine/mathSnake';
import type { SnakeCell } from '../../types/game';

export type Point = [number, number];

/** The step between two cells along the shorter way round a board of `size` cells. */
const nearest = (delta: number, size: number): number => delta - size * Math.round(delta / size);

/**
 * The snake's cells as one line that does not jump at the board's edges: each
 * point is its cell plus the short way from the one before, so a snake that
 * crosses an edge runs on past it, and the view draws that line again on the
 * other side.
 */
export const unwrapCells = (cells: readonly SnakeCell[], cols: number, rows: number): Point[] => {
  const points: Point[] = [];
  cells.forEach((cell, index) => {
    const before = cells[index - 1];
    const placed = points[index - 1];
    if (!before || !placed) {
      points.push([cell[0], cell[1]]);
      return;
    }
    points.push([
      placed[0] + nearest(cell[0] - before[0], cols),
      placed[1] + nearest(cell[1] - before[1], rows),
    ]);
  });
  return points;
};

/** One point of the snake's centre line, and how far along the line it is. */
export interface Sample {
  x: number;
  y: number;
  d: number;
}

export interface Centreline {
  samples: Sample[];
  /** How far along each cell of the line is, a corner at the middle of its arc. */
  at: number[];
  length: number;
}

const SAMPLE_STEP = 0.05;
/** A turn is drawn as a quarter circle this wide, so two turns in a row make an S. */
const TURN_RADIUS = 0.5;
const ARC_SAMPLES = 12;
/** A turn narrower than this is drawn as a corner. */
const MIN_TURN_RADIUS = 0.01;

const turns = (a: Point, b: Point, c: Point): boolean =>
  (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) !== 0;

/**
 * The line through the cells' centres, head first, as close samples with round
 * turns; a cell that repeats its neighbour is left out.
 */
export const centreline = (
  line: readonly Point[],
  /** The radius of the turn at a point (its index in the line once repeated cells are left out, and the last such index); the default is a full turn everywhere. */
  radiusAt: (index: number, last: number) => number = () => TURN_RADIUS,
): Centreline => {
  const points = line.filter((p, i) => {
    const before = line[i - 1];
    return !before || before[0] !== p[0] || before[1] !== p[1];
  });
  const samples: Sample[] = [];
  const at: number[] = [0];
  const push = (x: number, y: number): void => {
    const last = samples[samples.length - 1];
    samples.push({ x, y, d: last ? last.d + Math.hypot(x - last.x, y - last.y) : 0 });
  };
  const lineTo = (x: number, y: number): void => {
    const last = samples[samples.length - 1];
    if (!last) return push(x, y);
    const count = Math.max(1, Math.ceil(Math.hypot(x - last.x, y - last.y) / SAMPLE_STEP));
    for (let i = 1; i <= count; i++)
      push(last.x + ((x - last.x) * i) / count, last.y + ((y - last.y) * i) / count);
  };
  const first = points[0];
  if (!first) return { samples: [{ x: 0.5, y: 0.5, d: 0 }], at, length: 0 };
  push(first[0] + 0.5, first[1] + 0.5);
  for (let i = 1; i < points.length; i++) {
    const [before, here, after] = [points[i - 1], points[i], points[i + 1]];
    if (!before || !here) continue;
    const r = after && turns(before, here, after) ? radiusAt(i, points.length - 1) : 0;
    if (after && r > MIN_TURN_RADIUS) {
      const [inX, inY] = [here[0] - before[0], here[1] - before[1]];
      const [outX, outY] = [after[0] - here[0], after[1] - here[1]];
      const [cx, cy] = [here[0] + 0.5 - inX * r + outX * r, here[1] + 0.5 - inY * r + outY * r];
      lineTo(here[0] + 0.5 - inX * r, here[1] + 0.5 - inY * r);
      for (let k = 1; k <= ARC_SAMPLES; k++) {
        const tau = (k / ARC_SAMPLES) * (Math.PI / 2);
        push(
          cx + r * (-outX * Math.cos(tau) + inX * Math.sin(tau)),
          cy + r * (-outY * Math.cos(tau) + inY * Math.sin(tau)),
        );
        if (k === ARC_SAMPLES / 2) at.push(samples[samples.length - 1]?.d ?? 0);
      }
    } else {
      lineTo(here[0] + 0.5, here[1] + 0.5);
      at.push(samples[samples.length - 1]?.d ?? 0);
    }
  }
  if (points.length === 1) push(first[0] + 0.5, first[1] + 0.5);
  return { samples, at, length: samples[samples.length - 1]?.d ?? 0 };
};

/** Reads positions off a centre line at distances that only grow, so each lookup starts where the last stopped. */
const walker = (samples: readonly Sample[]) => {
  let i = 0;
  return (d: number): { x: number; y: number; tx: number; ty: number } => {
    const last = samples.length - 1;
    while (i < last - 1 && (samples[i + 1]?.d ?? 0) < d) i++;
    const a = samples[Math.min(i, last)] ?? { x: 0, y: 0, d: 0 };
    const b = samples[Math.min(i + 1, last)] ?? a;
    const run = b.d - a.d;
    const f = run > 0 ? Math.min(1, Math.max(0, (d - a.d) / run)) : 0;
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    return {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      tx: (b.x - a.x) / len,
      ty: (b.y - a.y) / len,
    };
  };
};

/** Widest just behind the head, then thinning to a small tail. */
const NECK = 0.6;
const TIP = 0.14;
const widthAt = (share: number): number => {
  const k = Math.min(1, Math.max(0, (share - 0.3) / 0.7));
  return TIP + (NECK - TIP) * (1 - k * k * (3 - 2 * k));
};
const TAIL_CAP_SAMPLES = 6;
/** The head faces the way the body ran this far behind it, so it turns over a turn instead of snapping. */
const HEAD_LOOK = 0.6;
const SPOT_FIRST = 0.75;
const SPOT_EVERY = 0.58;

export interface SnakeDrawing {
  /** The body, head end first, as a closed path with a rounded tail. */
  outline: string;
  /** The pattern down the back, as small diamonds. */
  spots: string;
  /** Where the head sits and the way it faces, in degrees: away from the body. */
  head: { x: number; y: number; angle: number };
}

const num = (n: number): string => String(Math.round(n * 100) / 100);

/** The snake's body between two distances along its centre line. */
export const drawSnake = (samples: readonly Sample[], start: number, end: number): SnakeDrawing => {
  const length = Math.max(end - start, 0.001);
  const at = walker(samples);
  const head = at(start);
  const back = walker(samples)(Math.min(start + HEAD_LOOK, end));
  const [faceX, faceY] = [head.x - back.x, head.y - back.y];
  const facing =
    Math.hypot(faceX, faceY) > 0.01 ? Math.atan2(faceY, faceX) : Math.atan2(-head.ty, -head.tx);
  const left: string[] = [];
  const right: string[] = [];
  const spots: string[] = [];
  let spotAt = SPOT_FIRST;
  const count = Math.max(2, Math.ceil(length / 0.08));
  let tailX = 0;
  let tailY = 0;
  let tailAngle = 0;
  let tailWidth = TIP;
  for (let i = 0; i <= count; i++) {
    const u = (length * i) / count;
    const p = at(start + u);
    const w = widthAt(u / length) / 2;
    const [nx, ny] = [-p.ty, p.tx];
    left.push(`${num(p.x + nx * w)} ${num(p.y + ny * w)}`);
    right.push(`${num(p.x - nx * w)} ${num(p.y - ny * w)}`);
    if (i === count) [tailX, tailY, tailAngle, tailWidth] = [p.x, p.y, Math.atan2(p.ty, p.tx), w];
    while (spotAt <= u && spotAt < length - 0.3) {
      const a = 0.2;
      const b = w * 0.55;
      spots.push(
        `M ${num(p.x + p.tx * a)} ${num(p.y + p.ty * a)} L ${num(p.x + nx * b)} ${num(p.y + ny * b)} L ${num(p.x - p.tx * a)} ${num(p.y - p.ty * a)} L ${num(p.x - nx * b)} ${num(p.y - ny * b)} Z`,
      );
      spotAt += SPOT_EVERY;
    }
  }
  const cap: string[] = [];
  for (let k = 1; k < TAIL_CAP_SAMPLES; k++) {
    const phi = tailAngle + Math.PI / 2 - (k / TAIL_CAP_SAMPLES) * Math.PI;
    cap.push(`${num(tailX + Math.cos(phi) * tailWidth)} ${num(tailY + Math.sin(phi) * tailWidth)}`);
  }
  return {
    outline: `M ${left.concat(cap, right.reverse()).join(' L ')} Z`,
    spots: spots.join(' '),
    head: { x: head.x, y: head.y, angle: (facing * 180) / Math.PI },
  };
};

/**
 * One frame of a step, `t` from 0 to 1. The turn the old head sits on grows from
 * a point to its full curve as the head leaves it, and the turn next to the old
 * tail shrinks to a point as the tail reaches it, so both ends keep to the
 * straight stretch of the line and move exactly one cell a step. `line` runs
 * from the new head to the cell the tail left, or to the tail itself when it
 * did not move. It needs at least four distinct cells when the tail moves, so
 * the two turns are different ones.
 */
export const crawlFrame = (line: readonly Point[], t: number, tailMoves: boolean): SnakeDrawing => {
  const { samples, length } = centreline(line, (index, last) => {
    if (index === 1) return TURN_RADIUS * t;
    return tailMoves && index === last - 1 ? TURN_RADIUS * (1 - t) : TURN_RADIUS;
  });
  return drawSnake(samples, 1 - t, tailMoves ? length - t : length);
};

/** The offsets at which a copy of a line drawn across the board's edge still shows on the board. */
export const wrapOffsets = (points: readonly Point[], cols: number, rows: number): Point[] => {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [minX, maxX] = [Math.min(...xs) - 1, Math.max(...xs) + 2];
  const [minY, maxY] = [Math.min(...ys) - 1, Math.max(...ys) + 2];
  const offsets: Point[] = [];
  for (const oy of [0, -rows, rows]) {
    for (const ox of [0, -cols, cols]) {
      if (maxX + ox > 0 && minX + ox < cols && maxY + oy > 0 && minY + oy < rows) {
        offsets.push([ox, oy]);
      }
    }
  }
  return offsets;
};

/**
 * Whether `next` is `prev` one step on: the head one cell further and every
 * other cell where the one before it was, a grown snake allowed to keep its
 * tail. Returns the cell the tail has just left.
 */
export const crawlOf = (
  prev: readonly SnakeCell[],
  next: readonly SnakeCell[],
  cols: number,
  rows: number,
): SnakeCell | null => {
  const [oldHead, newHead] = [prev[0], next[0]];
  const prevTail = prev[prev.length - 1];
  if (!oldHead || !newHead || !prevTail || next.length < prev.length) return null;
  const apart =
    Math.abs(nearest(newHead[0] - oldHead[0], cols)) +
    Math.abs(nearest(newHead[1] - oldHead[1], rows));
  if (apart !== 1) return null;
  for (let i = 0; i < prev.length - 1; i++) {
    const kept = prev[i];
    const moved = next[i + 1];
    if (!kept || !moved || !sameCell(kept, moved)) return null;
  }
  return prevTail;
};

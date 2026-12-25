/**
 * Klotsipildid's blocks: their shapes on a grid of cells, how they turn and mirror, what part of the grid
 * each covers, and when they make the figure. A cell is cut by its diagonals into four, which is as
 * fine as the straight shapes need; a round one covers a part that only its like can.
 */
export const SHAPES = [
  'square',
  'block',
  'bar',
  'beam',
  'corner',
  'wedge',
  'roof',
  'gable',
  'slice',
  'quarter',
  'dome',
  'disc',
] as const;
export type Shape = (typeof SHAPES)[number];
export type Turn = 0 | 1 | 2 | 3;
/** A shape turned so many quarters clockwise. */
export interface Turned {
  shape: Shape;
  turn: Turn;
}
/** With the upper left cell of its box. */
export interface Laid extends Turned {
  x: number;
  y: number;
}
type Point = readonly [x: number, y: number];
interface Drawing {
  width: number;
  height: number;
  /** Clockwise from any corner, in cells. */
  points: readonly Point[];
}

const STEP = 7.5;
/** Points along a circle, clockwise, in degrees from the right. */
const arc = (cx: number, cy: number, r: number, from: number, to: number): Point[] =>
  Array.from({ length: Math.round((to - from) / STEP) + 1 }, (_, i) => {
    const angle = ((from + i * STEP) * Math.PI) / 180;
    return [cx + r * Math.cos(angle), cy + r * Math.sin(angle)] as const;
  });
const drawn = (width: number, height: number, ...points: Point[]): Drawing => ({
  width,
  height,
  points,
});

/** As they are before any turn; those with one square corner have it at the lower left. */
const DRAWINGS: Record<Shape, Drawing> = {
  square: drawn(1, 1, [0, 0], [1, 0], [1, 1], [0, 1]),
  block: drawn(2, 2, [0, 0], [2, 0], [2, 2], [0, 2]),
  bar: drawn(2, 1, [0, 0], [2, 0], [2, 1], [0, 1]),
  beam: drawn(3, 1, [0, 0], [3, 0], [3, 1], [0, 1]),
  corner: drawn(1, 1, [0, 0], [1, 1], [0, 1]),
  wedge: drawn(2, 2, [0, 0], [2, 2], [0, 2]),
  roof: drawn(2, 1, [1, 0], [2, 1], [0, 1]),
  gable: drawn(4, 2, [2, 0], [4, 2], [0, 2]),
  slice: drawn(1, 1, ...arc(0, 1, 1, -90, 0), [0, 1]),
  quarter: drawn(2, 2, ...arc(0, 2, 2, -90, 0), [0, 2]),
  dome: drawn(2, 1, ...arc(1, 1, 1, -180, 0)),
  disc: drawn(2, 2, ...arc(1, 1, 1, 0, 360 - STEP)),
};

export function drawingOf({ shape, turn }: Turned): Drawing {
  let now = DRAWINGS[shape];
  for (let i = 0; i < turn; i++) {
    const { width, height, points } = now;
    now = {
      width: height,
      height: width,
      points: points.map(([x, y]) => [height - y, x] as const),
    };
  }
  return now;
}
export const turnOn = ({ turn }: Turned): Turn => ((turn + 1) % 4) as Turn;

/** A part of a cell: a quarter of it, or what a round shape covers of it; both turn with the shape. */
interface Part {
  x: number;
  y: number;
  of: string;
  turn: number;
}
const partName = ({ x, y, of, turn }: Part): string => `${x},${y} ${of}${turn % 4}`;

const inside = (points: readonly Point[], x: number, y: number): boolean =>
  points.every(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length]!;
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
  });
const slice = (x: number, y: number, turn: number): Part => ({ x, y, of: 'round', turn });
const ROUND: Partial<Record<Shape, readonly Part[]>> = {
  slice: [slice(0, 0, 0)],
  dome: [slice(0, 0, 3), slice(1, 0, 0)],
  disc: [slice(0, 0, 3), slice(1, 0, 0), slice(1, 1, 1), slice(0, 1, 2)],
  quarter: [0, 1, 2, 3].map((i) => ({ x: i % 2, y: i >> 1, of: `large${i}-`, turn: 0 })),
};
function partsOf(shape: Shape): readonly Part[] {
  const round = ROUND[shape];
  if (round) return round;
  const { width, height, points } = DRAWINGS[shape];
  const parts: Part[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      for (const [turn, [dx, dy]] of [
        [0.5, 0.2],
        [0.8, 0.5],
        [0.5, 0.8],
        [0.2, 0.5],
      ].entries())
        if (inside(points, x + dx!, y + dy!)) parts.push({ x, y, of: 'flat', turn });
  return parts;
}

/** The parts of the grid a laid block covers, by name. */
export function coverOf({ shape, turn, x, y }: Laid): string[] {
  let height = DRAWINGS[shape].height;
  let width = DRAWINGS[shape].width;
  let parts = partsOf(shape);
  for (let i = 0; i < turn; i++) {
    const high = height;
    parts = parts.map((part) => ({
      ...part,
      x: high - 1 - part.y,
      y: part.x,
      turn: part.turn + 1,
    }));
    [width, height] = [height, width];
  }
  return parts.map((part) => partName({ ...part, x: part.x + x, y: part.y + y }));
}
export const coverAll = (blocks: readonly Laid[]): Set<string> => new Set(blocks.flatMap(coverOf));

const cellOf = (part: string): string => part.slice(0, part.indexOf(' '));
/** Whether two blocks lie over each other. In a cell with a round one there is room for nothing else. */
export function clash(a: Laid, b: Laid): boolean {
  const [one, other] = [coverOf(a), coverOf(b)];
  return one.some((part) =>
    other.some(
      (its) =>
        part === its ||
        (cellOf(part) === cellOf(its) && !(part.includes('flat') && its.includes('flat'))),
    ),
  );
}

export interface Grid {
  width: number;
  height: number;
}
/** Whether a block can lie there: on the grid, over no other, and inside `within` when it is given. */
export function fits(
  block: Laid,
  others: readonly Laid[],
  { width, height }: Grid,
  within?: ReadonlySet<string>,
): boolean {
  const box = drawingOf(block);
  if (block.x < 0 || block.y < 0) return false;
  if (block.x + box.width > width || block.y + box.height > height) return false;
  if (within && !coverOf(block).every((part) => within.has(part))) return false;
  return !others.some((other) => clash(block, other));
}

/** Whether the blocks make the figure, whichever ones and in whatever order they were laid. */
export function makes(blocks: readonly Laid[], figure: readonly Laid[]): boolean {
  const [now, wanted] = [coverAll(blocks), coverAll(figure)];
  return now.size === wanted.size && [...now].every((part) => wanted.has(part));
}

const ONE_CORNER: readonly Shape[] = ['corner', 'wedge', 'slice', 'quarter'];
/** As a mirror at the grid's left or right edge shows it. */
export function mirrored<Block extends Laid>(block: Block, width: number): Block {
  const turn = ONE_CORNER.includes(block.shape) ? 3 - block.turn : (4 - block.turn) % 4;
  return { ...block, x: width - block.x - drawingOf(block).width, turn: turn as Turn };
}
/** The grid with its blocks turned a quarter clockwise. */
export const onItsSide = <Block extends Laid>(block: Block, height: number): Block => ({
  ...block,
  x: height - block.y - drawingOf(block).height,
  y: block.x,
  turn: turnOn(block),
});

/** Whether two shapes turned so look the same. */
export const sameLook = (a: Turned, b: Turned): boolean =>
  a.shape === b.shape &&
  JSON.stringify(coverOf({ ...a, x: 0, y: 0 }).sort()) ===
    JSON.stringify(coverOf({ ...b, x: 0, y: 0 }).sort());

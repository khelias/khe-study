/** The ground a mole digs in, as cells; worms creep about in it and drop into any tunnel they meet. */
import type { RngFunction } from '../../types/game';
import { getRandom } from '../../engine/rng';

export type Cell = number;
export interface Ground {
  wide: number;
  deep: number;
  stones: ReadonlySet<Cell>;
}
export const colOf = ({ wide }: Ground, cell: Cell) => cell % wide;
export const rowOf = ({ wide }: Ground, cell: Cell) => Math.floor(cell / wide);

export function nextTo(ground: Ground, cell: Cell): Cell[] {
  const { wide, deep, stones } = ground;
  const [x, y] = [colOf(ground, cell), rowOf(ground, cell)];
  return [
    ...(x > 0 ? [cell - 1] : []),
    ...(x < wide - 1 ? [cell + 1] : []),
    ...(y > 0 ? [cell - wide] : []),
    ...(y < deep - 1 ? [cell + wide] : []),
  ].filter((one) => !stones.has(one));
}

/** The way from one cell to another round the stones; a cell of a tunnel costs less than one to be dug. */
export function wayTo(ground: Ground, dug: ReadonlySet<Cell>, from: Cell, to: Cell): Cell[] {
  const cost = new Map<Cell, number>([[from, 0]]);
  const before = new Map<Cell, Cell>();
  const open = [from];
  while (open.length > 0) {
    open.sort((a, b) => cost.get(a)! - cost.get(b)!);
    const cell = open.shift()!;
    if (cell === to) break;
    for (const next of nextTo(ground, cell)) {
      const far = cost.get(cell)! + (dug.has(next) ? 1 : 1.6);
      if (far >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next, far);
      before.set(next, cell);
      open.push(next);
    }
  }
  const way: Cell[] = [];
  for (
    let cell: Cell | undefined = to;
    cell !== undefined && cell !== from;
    cell = before.get(cell)
  )
    way.unshift(cell);
  return before.has(to) ? way : [];
}

/** The mole begins in the middle of the topmost row, and every cell can be reached. */
export function layGround(wide: number, deep: number, count: number, rng: RngFunction): Ground {
  const start = Math.floor(wide / 2);
  let stones = new Set<Cell>();
  for (let tries = 0; stones.size < count && tries < count * 12; tries += 1) {
    const cell = wide + Math.floor(rng() * wide * (deep - 1));
    if (cell === start + wide || stones.has(cell)) continue;
    const more = new Set([...stones, cell]);
    const ground = { wide, deep, stones: more };
    const seen = new Set([start]);
    const open = [start];
    while (open.length > 0)
      for (const next of nextTo(ground, open.pop()!))
        if (!seen.has(next)) {
          seen.add(next);
          open.push(next);
        }
    if (seen.size === wide * deep - more.size) stones = more;
  }
  return { wide, deep, stones };
}

export interface Worm {
  key: number;
  at: Cell;
}
/** Where a worm creeps next: one in a tunnel stays, and one in the ground keeps away from the mole that digs near it. */
export function creeps(
  worm: Worm,
  ground: Ground,
  dug: ReadonlySet<Cell>,
  mole: Cell,
  rng: RngFunction,
): Cell {
  if (dug.has(worm.at)) return worm.at;
  const far = (cell: Cell) =>
    Math.abs(colOf(ground, cell) - colOf(ground, mole)) +
    Math.abs(rowOf(ground, cell) - rowOf(ground, mole));
  const ways = nextTo(ground, worm.at).filter((cell) => rowOf(ground, cell) > 0);
  if (ways.length === 0) return worm.at;
  if (far(worm.at) < 3) return [...ways].sort((a, b) => far(b) - far(a))[0]!;
  return getRandom(ways, rng)!;
}

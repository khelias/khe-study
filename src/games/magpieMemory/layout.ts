/** Where the heaps, the two players and what they have found lie on a screen, and the ways between. */
import { clearingFrom, type Point } from '../../components/oak/layout';
import { isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import type { Player } from '../../engine/magpieMemory';
import { clamp } from '../../utils/clamp';
import { smooth } from '../../utils/smooth';

/** The prompt's strip under the bar. */
const PROMPT = 60;
/** A heap with room round it, in units. */
const CELL = 112;
const MOST = 200;
/** A sign in the first row reaches this much of a heap's room over it. */
const SIGN = 0.3;

/** A heap's number, or where the magpie waits for its turn. */
export type Perch = number | 'home';

export interface DuelLayout {
  /** Side of the square a heap has. */
  cell: number;
  size: number;
  cols: number;
  /** Where each heap stands. */
  heaps: Point[];
  clearing: { left: number; top: number; scale: number };
  players: Record<Player, Point & { size: number }>;
  /** How tall the two are. */
  figure: number;
  /** Side of a found one, its size, and where the n-th found by each stands. */
  mini: number;
  small: number;
  piles: Record<Player, Point[]>;
}

/** From -1 to 1, the same each time: a heap does not lie quite in line. */
const strewn = (i: number, salt: number): number => Math.sin(i * 12.9 + salt * 78.2);

/** Rows without a gap at the end, unless one with a gap makes the heaps clearly larger. */
function columnsFor(count: number, width: number, height: number): { cols: number; cell: number } {
  let best = { cols: 1, cell: 0, worth: 0 };
  for (let cols = 3; cols <= 10; cols++) {
    const cell = Math.min(width / cols, height / (Math.ceil(count / cols) + SIGN), MOST);
    const worth = cell * (count % cols ? 0.85 : 1);
    if (worth > best.worth + 0.01) best = { cols, cell, worth };
  }
  return best;
}

export function layDuel(
  screen: { width: number; height: number },
  safe: Room,
  count: number,
): DuelLayout {
  const low = isLow(safe);
  const right = safe.left + safe.width;
  const bottom = safe.top + safe.height;
  const pairs = count / 2;
  // Beside the heaps where the screen is wide enough for them, else in a strip under them.
  const beside = !low && safe.width > safe.height;
  const figure = clamp(beside ? safe.width / 8 : low ? 54 : safe.width * 0.18, 50, 150);
  const strip = beside ? 12 : low ? 50 : figure + 26;
  const side = beside ? figure * 1.25 : low ? 14 : 6;
  const top = safe.top + (low ? PROMPT - 8 : PROMPT + 8 + promptExtra(safe));
  const room = { width: safe.width - 2 * side, height: bottom - strip - top };

  const { cols, cell } = columnsFor(count, room.width, room.height);
  const rows = Math.ceil(count / cols);
  const left = safe.left + safe.width / 2 - (cols * cell) / 2;
  const first = top + (room.height - (rows - SIGN) * cell) / 2;

  const floor = bottom - (beside ? 24 : 8);
  const players = {
    child: { x: safe.left + figure * (beside ? 0.62 : 0.5) + 4, y: floor, size: figure / 86 },
    magpie: {
      x: right - figure * 0.74 - 4,
      y: floor - figure * 0.12,
      size: figure / 118,
    },
  };
  // Three in a row over a player or beside it, and on a low screen all in one.
  const each = low ? pairs : 3;
  const reach = beside ? 0 : figure * 1.2;
  const across = beside ? figure * 1.3 : safe.width / 2 - reach - 12;
  const mini = Math.min(across / each, beside ? 60 : 44);
  const pile = (from: number, way: number): Point[] =>
    Array.from({ length: pairs }, (_, i) => ({
      x: from + way * (mini / 2 + (i % each) * mini),
      y: (beside ? floor - figure - 14 : floor - 4) - Math.floor(i / each) * mini * 0.95,
    }));
  return {
    cell,
    size: cell / CELL,
    cols,
    heaps: Array.from({ length: count }, (_, i) => ({
      x: left + ((i % cols) + 0.5 + 0.04 * strewn(i, 1)) * cell,
      y: first + (Math.floor(i / cols) + 0.68 + 0.07 * strewn(i, 2)) * cell,
    })),
    clearing: clearingFrom(screen, screen.height * (low ? 0.1 : 0.13)),
    players,
    figure,
    mini,
    small: (mini / CELL) * 1.05,
    piles: {
      child: pile(safe.left + reach + 8, 1),
      magpie: pile(right - reach - 8, -1),
    },
  };
}

/** In the air beside a heap and low, so that what comes up stays in sight. */
export function perchAt({ heaps, players, cell, cols }: DuelLayout, perch: Perch): Point {
  if (perch === 'home') return players.magpie;
  const { x, y } = heaps[perch]!;
  const last = perch % cols === cols - 1;
  return { x: x + (last ? -1 : 1) * cell * 0.72, y: y - cell * 0.1 };
}

/** The magpie on its way, in a bow; it looks where it flies, and at home at the heaps. */
export function magpieAt(
  layout: DuelLayout,
  from: Perch,
  to: Perch,
  share: number,
): Point & { size: number; left: boolean } {
  const [a, b] = [perchAt(layout, from), perchAt(layout, to)];
  const part = smooth(share);
  const [small, large] = [layout.players.magpie.size, Math.max(layout.size * 0.62, 0.45)];
  const sizeAt = (perch: Perch) => (perch === 'home' ? small : large);
  return {
    x: a.x + (b.x - a.x) * part,
    y: a.y + (b.y - a.y) * part - Math.sin(part * Math.PI) * layout.cell * 0.35,
    size: sizeAt(from) + (sizeAt(to) - sizeAt(from)) * part,
    left: share < 1 && a.x !== b.x ? b.x < a.x : to === 'home',
  };
}

/** How far heap `a` is from its place on its way to the place of `b`; they pass each other in a bow. */
export function tradeAt({ heaps, cell }: DuelLayout, a: number, b: number, share: number): Point {
  const [from, to] = [heaps[a]!, heaps[b]!];
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const far = Math.hypot(dx, dy) || 1;
  const part = smooth(share);
  const bow = Math.sin(part * Math.PI) * cell * 0.5;
  return { x: dx * part - (dy / far) * bow, y: dy * part + (dx / far) * bow };
}

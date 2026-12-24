/** Where the board, the model and the tray lie: under each other, or the board beside them on a wide screen. */
import { isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import { drawingOf } from '../../engine/blocks';
import type { BlockTask } from '../../types/game';
import { clamp } from '../../utils/clamp';

const PROMPT = 84;
/** On phones where a model task with a helper line wraps to three or four lines. */
const PROMPT_MODEL = 108;
const GAP = 12;
/** Round the figure on its board, in cells, and the largest a cell gets. */
const RIM = 0.45;
const MOST = 104;
/** Between two blocks in the tray, and the least a finger hits. */
const APART = { most: 14, least: 5 };
export const FINGER = 44;

export interface BlocksLayout {
  /** Pixels a cell on the board. */
  cell: number;
  /** The board, and in it the upper left corner of the grid. */
  board: Room;
  grid: { left: number; top: number };
  model: Room | null;
  tray: Room;
  /** The blocks in the tray are this much smaller, and lie with their middles here. */
  small: number;
  places: { x: number; y: number }[];
}

/** On a low screen the prompt ends before the tray. */
const asideOf = (safe: Room): number => clamp(safe.width * 0.44, 250, 460);
export const promptEnd = (safe: Room): number | undefined =>
  isLow(safe) ? asideOf(safe) + 16 : undefined;

/** How far a block reaches whichever way it is turned, in cells. */
const reach = (block: BlockTask['tray'][number]): number => {
  const { width, height } = drawingOf(block);
  return Math.max(width, height);
};

/** The blocks in rows, as large as there is room for. */
function layTray({ left, top, width, height }: Room, tray: BlockTask['tray'], cell: number) {
  let last: Pick<BlocksLayout, 'small' | 'places'> = { small: 0.3, places: [] };
  for (let small = 0.95; small > 0.2; small -= 0.05) {
    const apart = Math.max(APART.least, Math.min(APART.most, (small - 0.3) * 28));
    const sides = tray.map((block) => Math.max(FINGER, reach(block) * cell * small) + apart);
    const rows: number[][] = [[]];
    let used = 0;
    sides.forEach((side, i) => {
      if (used + side > width && rows[rows.length - 1]!.length > 0) {
        rows.push([]);
        used = 0;
      }
      rows[rows.length - 1]!.push(i);
      used += side;
    });
    const highs = rows.map((row) => Math.max(...row.map((i) => sides[i]!)));
    const high = highs.reduce((sum, one) => sum + one, 0);
    const places: { x: number; y: number }[] = [];
    let y = top + (height - high) / 2;
    rows.forEach((row, r) => {
      const wide = row.reduce((sum, i) => sum + sides[i]!, 0);
      let x = left + (width - wide) / 2;
      for (const i of row) {
        places[i] = { x: x + sides[i]! / 2, y: y + highs[r]! / 2 };
        x += sides[i]!;
      }
      y += highs[r]!;
    });
    last = { small, places };
    if (high <= height && Math.max(...sides) <= width) break;
  }
  return last;
}

export function layBlocks(safe: Room, task: BlockTask): BlocksLayout {
  const low = isLow(safe);
  const wide = safe.width > safe.height;
  const models = task.kind === 'copy';
  const top =
    safe.top + (models && !wide && safe.width < 768 ? PROMPT_MODEL : PROMPT + promptExtra(safe));
  const bottom = safe.top + safe.height - 10;
  const wideAside = asideOf(safe);
  const right = safe.left + safe.width - GAP;
  // On a low screen the tip button stands in the corner over the tray.
  const aside: Room = {
    left: right - wideAside,
    top: low ? safe.top + 62 : top,
    width: wideAside,
    height: bottom - (low ? safe.top + 62 : top),
  };
  const all: Room = {
    left: safe.left + GAP,
    top,
    width: safe.width - 2 * GAP,
    height: bottom - top,
  };
  const share = models ? (low ? 0.34 : wide ? 0.42 : 0.22) : 0;
  const column = wide ? aside : all;
  const modelHigh = column.height * share;
  const trayHigh = wide ? column.height - modelHigh : all.height * (models ? 0.32 : 0.36);
  const model = models ? { ...column, height: modelHigh - GAP } : null;
  const tray: Room = { ...column, top: bottom - trayHigh, height: trayHigh };
  const room: Room = wide
    ? { ...all, width: aside.left - GAP - all.left }
    : { ...all, top: top + modelHigh, height: all.height - modelHigh - trayHigh - GAP };
  const { width, height } = task.grid;
  const cell = Math.min(room.width / (width + 2 * RIM), room.height / (height + 2 * RIM), MOST);
  const board: Room = {
    width: (width + 2 * RIM) * cell,
    height: (height + 2 * RIM) * cell,
    left: 0,
    top: 0,
  };
  board.left = room.left + (room.width - board.width) / 2;
  board.top = room.top + (room.height - board.height) / 2;
  return {
    cell,
    board,
    grid: { left: board.left + RIM * cell, top: board.top + RIM * cell },
    model,
    tray,
    ...layTray(tray, task.tray, cell),
  };
}

/**
 * Where the board, the pier and the lake lie on a screen. The board and the pier have units of their
 * own, 66 to a square's width as `art/ships.py` draws them, and are scaled to the room they get.
 */
import { LOW_HEIGHT } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import { LAKE } from './pictures';

export const SQUARE = 66;
/** A square is lower than wide, since the lake is seen at a slant. */
export const ROW = SQUARE * Math.sin((54 * Math.PI) / 180);

/** The letters over the board and the numbers left of it. */
const LABELS = { left: 26, top: 24 };
/** Over and under the pier's middle, with the squirrel's tail and the piles, and its width. */
const PIERS = {
  low: { width: 368, above: 122, below: 100 },
  tall: { width: 262, above: 180, below: 152 },
};
/** The prompt's strip on top: a phone breaks a long question into more lines. */
const PROMPT = { wide: 62, narrow: 80 };
/** From the lake picture's top to its shoreline, and from the shoreline to the first row's water. */
const SHORELINE = 250;
const BEACH = 34;
const MOST = 1.65;

export interface Placed {
  /** The board's top left corner and the pier's middle, in the screen's pixels. */
  left: number;
  top: number;
  scale: number;
}

export interface ShipsLayout {
  board: Placed;
  pier: Placed & { kind: 'low' | 'tall' };
  lake: Placed;
}

/** A low, wide screen: the prompt goes over the pier and the board takes the whole height. */
export const isLow = (safe: { width: number; height: number }): boolean =>
  safe.height < LOW_HEIGHT && safe.width > safe.height;

export function layShips(
  screen: { width: number; height: number },
  safe: Room,
  gridSize: number,
): ShipsLayout {
  const boardW = gridSize * SQUARE + LABELS.left + 8;
  const boardH = gridSize * ROW + LABELS.top + 10;
  const beside = safe.width > safe.height * 1.05;
  const low = isLow(safe);
  const kind = beside ? 'tall' : 'low';
  const pier = PIERS[kind];
  const pierH = pier.above + pier.below;

  let board: Placed;
  let pierAt: Placed;
  if (beside) {
    const top = low ? 6 : PROMPT.wide;
    // A hint button stands at the top left, beside the board rather than over it.
    const edge = low ? 62 : 16;
    const room = { width: (safe.width - edge) * 0.6, height: safe.height - top - 8 };
    const boardScale = Math.min(room.width / boardW, room.height / boardH, MOST);
    const pierTop = low ? 48 : top;
    const pierScale = Math.min(
      (safe.width - edge - boardW * boardScale - 16) / pier.width,
      (safe.height - pierTop - 6) / pierH,
      MOST,
    );
    const free = safe.width - edge - boardW * boardScale - pier.width * pierScale;
    board = {
      scale: boardScale,
      left: safe.left + edge + free / 3 + LABELS.left * boardScale,
      top: safe.top + top + (room.height - boardH * boardScale) * 0.4 + LABELS.top * boardScale,
    };
    pierAt = {
      scale: pierScale,
      left: safe.left + safe.width - free / 3 - (pier.width * pierScale) / 2,
      top:
        safe.top +
        pierTop +
        (safe.height - pierTop - pierH * pierScale) * 0.4 +
        pier.above * pierScale,
    };
  } else {
    const pierScale = Math.min((safe.width - 6) / pier.width, (safe.height * 0.36) / pierH, MOST);
    const room = {
      width: safe.width - 12,
      height: safe.height - PROMPT.narrow - pierH * pierScale - 6,
    };
    const boardScale = Math.min(room.width / boardW, room.height / boardH, MOST);
    const free = room.height - boardH * boardScale;
    board = {
      scale: boardScale,
      left: safe.left + (safe.width - boardW * boardScale) / 2 + LABELS.left * boardScale,
      top: safe.top + PROMPT.narrow + Math.min(free * 0.45, 52) + LABELS.top * boardScale,
    };
    pierAt = {
      scale: pierScale,
      left: safe.left + safe.width / 2,
      top:
        board.top +
        gridSize * ROW * boardScale +
        10 * boardScale +
        Math.min(free * 0.25, 30) +
        pier.above * pierScale,
    };
  }

  // The shore lies just over the board, and the lake reaches past every edge of the screen.
  const shore = board.top - (LABELS.top + BEACH) * board.scale * 0.6;
  const scale = Math.max(
    0.8,
    board.scale * 0.8,
    screen.width / LAKE.width,
    shore / SHORELINE,
    (screen.height - shore) / (LAKE.height - SHORELINE),
  );
  return {
    board,
    pier: { ...pierAt, kind },
    lake: {
      scale,
      left: (screen.width - LAKE.width * scale) / 2,
      top: shore - SHORELINE * scale,
    },
  };
}

interface Spot {
  x: number;
  y: number;
}

/** Where things stand on each pier, in its units from its middle. */
export const ON_PIER: Record<
  'low' | 'tall',
  { squirrel: Spot; catapult: Spot; answers: Spot[]; answerSize: number; cones: Spot[] }
> = {
  low: {
    squirrel: { x: -72, y: -52 },
    catapult: { x: 50, y: -60 },
    answers: [-120, -40, 40, 120].map((x) => ({ x, y: 14 })),
    answerSize: 1,
    cones: [-66, 0, 66].map((x) => ({ x, y: 20 })),
  },
  tall: {
    squirrel: { x: 78, y: -104 },
    catapult: { x: -20, y: -108 },
    answers: [
      { x: -56, y: -28 },
      { x: 56, y: -28 },
      { x: -56, y: 62 },
      { x: 56, y: 62 },
    ],
    answerSize: 1.28,
    cones: [-70, 0, 70].map((x) => ({ x, y: 26 })),
  },
};
/** From the catapult's foot to the cone in its cup. */
export const CUP = { x: 52, y: -34 };

/**
 * Where the clearing, the oak, the stump, the log and the blocks lie on a screen. Everything stands
 * on a point and is scaled round it; units are those of `art/oak.py`, 60 to a letter block.
 */
import { isLow, promptExtra } from '../world/fit';
import type { Room } from '../world/WorldFrame';
import { CLEARING } from './pictures';

export type BlockKind = 'letter' | 'syllable';

export const BLOCK_WIDTH: Record<BlockKind, number> = { letter: 60, syllable: 96 };
/** From the point a block stands on up to its top edge, and down to its front one. */
export const BLOCK = { up: 63, down: 7 };
/** From the log's point up to its sawn face, where the blocks stand. */
export const LOG_TOP = 26;
/** From the stump's point up to its top, and to the middle of the disc on it. */
export const STUMP = { top: 38, disc: 107, height: 187, half: 76 };

/** Between two places of the log, and what the log has over at its ends. */
const LOG_GAP = 6;
const LOG_ENDS = 57;
/** A loose block with the grass round it. */
const LOOSE_GAP = 14;
const ROW = 86;
/** From the stump's foot to the log's, from there to the first loose row's, and under the last. */
const TO_LOG = 96;
const TO_LOOSE = 118;
const UNDER = 26;
/** The oak from its middle: half its trunk, and how far a bough reaches. */
const TRUNK = 50;
const BOUGH = 124;
const PROMPT = 60;
const MOST = 1.65;

export interface Point {
  x: number;
  y: number;
}
export interface Stand extends Point {
  scale: number;
}

/** Standing there, as a style. */
export const at = ({ x, y, scale }: Stand) => ({
  transform: `translate(${x}px, ${y}px) scale(${scale})`,
});

export interface OakLayout {
  clearing: { left: number; top: number; scale: number };
  leaves: Stand;
  trunk: Stand;
  nest: Point;
  /** Where the squirrel stands after so many right answers; the last is the nest. */
  steps: Point[];
  stump: Stand;
  log: Stand;
  /** A block's stand on each place of the log, and loose on the grass. */
  places: Stand[];
  loose: Stand[];
}

export interface OakTask {
  kind: BlockKind;
  /** Places on the log and blocks on the grass. */
  places: number;
  loose: number;
  /** Right answers that bring the squirrel home. */
  climb: number;
}

const logWidth = ({ kind, places }: OakTask) =>
  places * (BLOCK_WIDTH[kind] + LOG_GAP) - LOG_GAP + LOG_ENDS;

/** The number of rows that shows the loose blocks largest, given what each number leaves. */
function bestRows(
  { kind, loose }: OakTask,
  width: number,
  scaleFor: (rows: number) => number,
  grow = 1,
): { rows: number; columns: number; scale: number; looseScale: number } {
  const pitch = BLOCK_WIDTH[kind] + LOOSE_GAP;
  const tries = [1, 2, 3].map((rows) => {
    const columns = Math.ceil(loose / rows);
    const scale = scaleFor(rows);
    return { rows, columns, scale, looseScale: Math.min(scale * grow, width / (columns * pitch)) };
  });
  return tries.reduce((best, one) =>
    one.looseScale + one.scale * 0.3 > best.looseScale + best.scale * 0.3 + 0.01 ? one : best,
  );
}

/** The clearing reaches past every edge of the screen, its ground at the point `at`. */
export function fitClearing(
  screen: { width: number; height: number },
  at: Point,
  least: number,
): { left: number; top: number; scale: number } {
  const { width, height, log } = CLEARING;
  const scale = Math.max(
    least,
    at.x / log.x,
    (screen.width - at.x) / (width - log.x),
    at.y / log.y,
    (screen.height - at.y) / (height - log.y),
  );
  return { left: at.x - log.x * scale, top: at.y - log.y * scale, scale };
}

/** The clearing with the far edge of its grass at `y`, wherever the screen's shape puts the rest. */
export function clearingFrom(
  screen: { width: number; height: number },
  y: number,
): { left: number; top: number; scale: number } {
  const { width, height, edge } = CLEARING;
  const scale = Math.max(screen.width / width, y / edge, (screen.height - y) / (height - edge));
  return { left: (screen.width - width * scale) / 2, top: y - edge * scale, scale };
}

export function layOak(
  screen: { width: number; height: number },
  safe: Room,
  task: OakTask,
): OakLayout {
  const low = isLow(safe);
  const wide = !low && safe.width > safe.height * 1.1;
  const right = safe.left + safe.width;
  const bottom = safe.top + safe.height;

  let trunk: Stand;
  let stump: Stand;
  let log: Stand;
  /** The loose blocks' middle, their first row's foot and how large they are. */
  let grass: { x: number; y: number; rows: number; columns: number; scale: number };

  if (low) {
    // The stump, the log with the blocks and the oak stand side by side.
    const size = Math.min((safe.height - PROMPT) / 215, 1.2);
    const from = safe.left + (2 * STUMP.half + 14) * size;
    trunk = { x: right - (TRUNK + 8) * size, y: bottom - 44, scale: size };
    const width = trunk.x - (BOUGH + 6) * size - from;
    const fit = bestRows(task, width, (rows) =>
      Math.min((safe.height - PROMPT) / (BLOCK.up + LOG_TOP + 92 + (rows - 1) * ROW + 16), 1.2),
    );
    const x = from + width / 2;
    const scale = Math.min(fit.scale, width / logWidth(task));
    const y = safe.top + PROMPT + (BLOCK.up + LOG_TOP) * scale;
    log = { x, y, scale };
    stump = { x: safe.left + (STUMP.half + 8) * size, y: bottom - 30, scale: size };
    grass = { ...fit, scale: fit.looseScale, x, y: y + 92 * fit.looseScale };
  } else {
    const prompt = PROMPT + promptExtra(safe);
    const height = safe.height - prompt;
    const trunkIn = wide ? Math.max(safe.width * 0.17, 90) : 50 * Math.min(safe.width / 390, 1.65);
    const trunkX = right - trunkIn;
    const widest = Math.min(MOST, safe.width / 384);
    const playRight = (size: number) => (wide ? trunkX - (TRUNK + 60) * size : right);
    const need = (rows: number) => STUMP.height + TO_LOG + TO_LOOSE + (rows - 1) * ROW + UNDER;
    const scaleFor = (rows: number) => Math.min(widest, height / need(rows));
    const fit = bestRows(task, playRight(scaleFor(1)) - safe.left - 8, scaleFor, 1.1);
    const size = fit.scale;
    const width = playRight(size) - safe.left - 8;
    const x = safe.left + 4 + width / 2;
    const free = height - need(fit.rows) * size;
    const y = safe.top + prompt + free * 0.6 + (STUMP.height + TO_LOG) * size;
    log = { x, y, scale: Math.min(size, width / logWidth(task)) };
    trunk = { x: trunkX, y: y - 46 * size, scale: size };
    stump = {
      x: wide ? x : trunkX - (BOUGH + 8 + STUMP.half) * size,
      y: y - TO_LOG * size,
      scale: size,
    };
    grass = {
      ...fit,
      scale: fit.looseScale,
      x,
      y: y + TO_LOOSE * size + free * 0.12,
    };
  }

  // Under the bar, the prompt and the tip button, which stands over the trunk on a phone.
  const nest = {
    x: trunk.x - 8 * trunk.scale,
    y: safe.top + (low ? 58 : 64) + 34 * trunk.scale,
  };
  const start = { x: trunk.x - (TRUNK + 26) * trunk.scale, y: trunk.y + 4 };
  const rise = (nest.y + 24 * trunk.scale - start.y) / task.climb;
  const steps = Array.from({ length: task.climb + 1 }, (_, i) =>
    i === 0
      ? start
      : i === task.climb
        ? { x: nest.x, y: nest.y + 24 * trunk.scale }
        : { x: trunk.x - (TRUNK + 36) * trunk.scale, y: start.y + rise * i },
  );

  const step = (BLOCK_WIDTH[task.kind] + LOG_GAP) * log.scale;
  const places = Array.from({ length: task.places }, (_, i) => ({
    x: log.x + (i - (task.places - 1) / 2) * step,
    y: log.y - LOG_TOP * log.scale,
    scale: log.scale,
  }));
  const pitch = (BLOCK_WIDTH[task.kind] + LOOSE_GAP) * grass.scale;
  const loose = Array.from({ length: task.loose }, (_, i) => {
    const row = Math.floor(i / grass.columns);
    const inRow = Math.min(grass.columns, task.loose - row * grass.columns);
    return {
      x: grass.x + ((i % grass.columns) - (inRow - 1) / 2) * pitch,
      y: grass.y + row * ROW * grass.scale,
      scale: grass.scale,
    };
  });

  return {
    clearing: fitClearing(screen, log, trunk.scale * (low ? 0.5 : 0.8)),
    leaves: {
      x: trunk.x,
      y: -6,
      scale: Math.max(0.8, trunk.scale * 0.9, (2 * screen.width) / 1700),
    },
    trunk,
    nest,
    steps,
    stump,
    log,
    places,
    loose,
  };
}

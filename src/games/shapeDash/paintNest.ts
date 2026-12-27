/** Home: the squirrel's oak, the nuts of every round at its foot, and the squirrels they brought. */
import { FRIENDS_AT, friendsAt } from '../../meta/nest';
import { clamp } from '../../utils/clamp';
import type { Scene } from './paint';
import { drawOak, drawPiece, drawWaiting } from './pictures';

/** What the nest had when the round began, and what this round brought; it lands on the heap. */
export interface Nest {
  before: number;
  brought: number;
}

const LAND = { after: 0.2, takes: 1.3 };
/** The heap at this many nuts, when every squirrel has come, and how many of them it is drawn with. */
const FULL = { nuts: FRIENDS_AT[4], seen: 64 };
const NUT = { wide: 12, high: 9.5 };
const HEAP_X = 66;
const FRIEND_SIZE = 0.62;
/** Where the squirrels are, from the tree's middle and over the boards; the last is on the heap. */
const FRIENDS = [
  [-52, 0],
  [172, 0],
  [204, 0],
  [-22, 0],
  [HEAP_X, 82],
] as const;
/** Round the trunk, without the shadow `art/oak.py` draws on the ground beside it. */
const TRUNK = [
  [-110, -1200],
  [54, -1200],
  [56, -110],
  [62, -58],
  [77, -29],
  [114, -2],
  [56, 5],
  [52, 27],
  [-110, 27],
] as const;

function drawTree(ctx: CanvasRenderingContext2D, x: number): void {
  ctx.save();
  ctx.translate(x, -8);
  ctx.beginPath();
  for (const [dx, y] of TRUNK) ctx.lineTo(dx, y);
  ctx.clip();
  drawOak(ctx, 'trunk', 0, 0);
  ctx.restore();
  drawOak(ctx, 'nest', x, -150);
}

/** A heap grows a little with every round, less the more there is. */
function drawHeap(ctx: CanvasRenderingContext2D, x: number, nuts: number): void {
  let left = Math.min(FULL.seen, Math.round(FULL.seen * Math.sqrt(nuts / FULL.nuts)));
  // Rows of 9, 7, 5 and so on, from the least that hold them all.
  let row = 1;
  while (((row + 1) / 2) ** 2 < left) row += 2;
  for (let up = 6; left > 0; row -= 2, up += NUT.high) {
    const count = Math.min(left, row);
    for (let i = 0; i < count; i++) {
      drawPiece(ctx, 'nut', x + (i - (count - 1) / 2) * NUT.wide, -up - ((i * 7) % 3));
    }
    left -= count;
  }
}

export function drawNest(ctx: CanvasRenderingContext2D, scene: Scene, x: number): void {
  const { state, nest, still } = scene;
  const home = state.mode === 'home';
  const landed = home ? clamp((state.since - LAND.after) / LAND.takes, 0, 1) : 0;
  const total = nest.before + Math.round(nest.brought * landed);

  drawTree(ctx, x);
  drawHeap(ctx, x + HEAP_X, total);
  for (const [i, [dx, up]] of FRIENDS.slice(0, friendsAt(total)).entries()) {
    ctx.save();
    ctx.translate(x + dx, -up - (still ? 0 : 5 * Math.abs(Math.sin(state.time * 5 + i))));
    ctx.scale(i % 2 ? -FRIEND_SIZE : FRIEND_SIZE, FRIEND_SIZE);
    drawWaiting(ctx, still ? 'stand' : 'idle', i + 2, state.time * 1000);
    ctx.restore();
  }
}

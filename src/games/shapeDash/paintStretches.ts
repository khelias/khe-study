/** The boards, and the five stretches between them. */
import { BOARD, type RunState } from '../../engine/shapeDash';
import { beeAt } from '../../engine/shapeDash/glide';
import { depthOf } from '../../engine/shapeDash/leaves';
import { ROPE, ropeAngle } from '../../engine/shapeDash/ropes';
import { SLOPE } from '../../engine/shapeDash/slope';
import { thingAt } from '../../engine/shapeDash/stumps';
import type {
  ShapeDashGlide,
  ShapeDashLeaves,
  ShapeDashRopes,
  ShapeDashSlope,
  ShapeDashStumps,
  ShapeDashStretch,
} from '../../types/game';
import type { Scene } from './paint';
import places from './art/places.json';
import { drawPiece, STRIP, type PieceName } from './pictures';

type Draw = CanvasRenderingContext2D;

const BEAM = 114;
const PLANKS: readonly PieceName[] = ['plank-1', 'plank-2', 'plank-3', 'plank-4', 'plank-5'];
/** How far under the boards the foot of a bank is drawn. */
const FOOT_DOWN = 92;
/** `BEAM` in `art/run.py`. */
const BEAM_LENGTH = 120;
/** A slope is seen this far under the boards; `art/pack.py` cuts its pictures there. */
const SLOPE_DOWN = 105;
const STONE = 17;

export const mod = (a: number, n: number): number => ((a % n) + n) % n;

/** Runs `draw` with only this part of the world open, `y` down from the boards. */
function within(ctx: Draw, box: [x: number, y: number, w: number, h: number], draw: () => void) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(...box);
  ctx.clip();
  draw();
  ctx.restore();
}

/** A row of the same piece over a span, each where it always is, so none of them slides. */
function row(
  ctx: Draw,
  { camera, width }: Scene,
  name: PieceName,
  to: Span,
  y: number,
  wide: number,
) {
  const from = Math.max(to[0], camera.x);
  const end = Math.min(to[1], camera.x + width);
  for (let i = Math.floor(from / wide); i * wide < end; i++) {
    drawPiece(ctx, name, (i + 0.5) * wide, y);
  }
}
type Span = readonly [from: number, to: number];

function drawBoards(ctx: Draw, { camera, width }: Scene, [a, b]: Span, holes: Set<number>) {
  const from = Math.max(a, camera.x - BEAM);
  const to = Math.min(b, camera.x + width + BEAM);
  for (let i = Math.floor(from / BEAM); i * BEAM < to; i++) {
    const x = (i + 0.5) * BEAM;
    if (x > a && x < b) drawPiece(ctx, 'beam', x);
  }
  for (let i = Math.floor(from / BOARD); i * BOARD < to; i++) {
    const x = (i + 0.5) * BOARD;
    if (x > a - 8 && x < b + 8 && !holes.has(i)) drawPiece(ctx, PLANKS[mod(i, 5)]!, x);
  }
}

/** The walk everywhere but where a stretch has water or grass in its place. */
export function drawWalk(ctx: Draw, scene: Scene): void {
  const holes = new Set<number>();
  let from = -Infinity;
  for (const stretch of scene.problem.stretches) {
    if (stretch.kind === 'stumps') {
      for (const { type, x } of stretch.things) {
        const board = Math.round(x / BOARD);
        if (type === 'gap') holes.add(board - 1).add(board);
      }
    } else {
      drawBoards(ctx, scene, [from, stretch.from], holes);
      from = stretch.to;
    }
  }
  drawBoards(ctx, scene, [from, Infinity], holes);
}

/** Both banks: where the bog's ground goes under the water, and mounds over the ends. */
function drawBanks(ctx: Draw, [a, b]: Span, out: number): void {
  drawPiece(ctx, 'pool-left', a - out, -2);
  drawPiece(ctx, 'pool-right', b + out, -2);
  drawPiece(ctx, 'foot-left', a - 24, FOOT_DOWN);
  drawPiece(ctx, 'foot-right', b + 24, FOOT_DOWN);
}

function drawWater(ctx: Draw, scene: Scene, span: Span): void {
  const [a, b] = span;
  within(ctx, [a, -20, b - a, 260], () => row(ctx, scene, 'pool', span, -6, STRIP.width));
  within(ctx, [a - 22, 0, b - a + 44, 260], () =>
    row(ctx, scene, 'foot', [a - 22, b + 22], FOOT_DOWN, places.foot[2]!),
  );
  drawBanks(ctx, span, 12);
}

function drawStumps(ctx: Draw, { state }: Scene, stretch: ShapeDashStumps): void {
  for (const [i, { x, type }] of stretch.things.entries()) {
    if (type === 'gap') continue;
    if (type !== 'boulder') {
      drawPiece(ctx, type === 'tallStump' ? 'stump-tall' : type, x);
      continue;
    }
    const now = thingAt(state, stretch, i);
    ctx.fillStyle = 'rgb(30 40 30 / 0.3)';
    ctx.beginPath();
    ctx.ellipse(now, 2, 18, 4, 0, 0, 2 * Math.PI);
    ctx.fill();
    // The stone turns without the shadow its picture has.
    ctx.save();
    ctx.translate(now, -STONE);
    ctx.rotate((now - x) / STONE);
    ctx.beginPath();
    ctx.arc(0, 0, STONE + 0.5, 0, 2 * Math.PI);
    ctx.clip();
    drawPiece(ctx, 'boulder', 0, STONE);
    ctx.restore();
  }
}

function drawLeaves(ctx: Draw, { state, still }: Scene, stretch: ShapeDashLeaves): void {
  for (const [i, { x, dives }] of stretch.leaves.entries()) {
    const depth = depthOf(state, stretch, i);
    const rocks = still ? 0 : 1.2 * Math.sin(state.time * 1.8 + i * 2);
    ctx.globalAlpha = 1 - 0.75 * depth;
    drawPiece(ctx, dives ? 'leaf-dives' : 'leaf-stays', x, 6 + 16 * depth - rocks);
  }
  ctx.globalAlpha = 1;
}

function drawRopes(ctx: Draw, { state }: Scene, stretch: ShapeDashRopes): void {
  const [from, to] = [stretch.from + 14, stretch.to - 14];
  drawPiece(ctx, 'rope-post', from, 4);
  drawPiece(ctx, 'rope-post', to, 4);
  within(ctx, [from - 24, -ROPE.up - 40, to - from + 48, 80], () => {
    for (let x = from - BEAM_LENGTH / 2; x < to + BEAM_LENGTH; x += BEAM_LENGTH) {
      drawPiece(ctx, 'rope-beam', x, -ROPE.up);
    }
  });
  for (const [i, { x }] of stretch.ropes.entries()) {
    ctx.save();
    ctx.translate(x, -ROPE.up);
    ctx.rotate(-ropeAngle(state, stretch, i));
    drawPiece(ctx, 'rope');
    ctx.restore();
  }
}

function drawSlope(ctx: Draw, scene: Scene, { from, to, waves }: ShapeDashSlope): void {
  within(ctx, [from, -700, to - from, 700 + SLOPE_DOWN], () => {
    drawPiece(ctx, `climb-${waves}`, from + SLOPE.climb / 2);
    for (let i = waves - 1; i >= 0; i--) {
      const x = from + SLOPE.climb + (i + 0.5) * SLOPE.wave;
      drawPiece(ctx, 'wave', x, -(waves - i) * SLOPE.step);
    }
    drawPiece(ctx, 'way-out', to - SLOPE.out / 2);
  });
  within(ctx, [from - 22, 40, to - from + 44, 200], () =>
    row(ctx, scene, 'foot', [from - 22, to + 22], FOOT_DOWN - 4, places.foot[2]!),
  );
  drawBanks(ctx, [from, to], 4);
}

export function drawBees(ctx: Draw, state: RunState, { bees }: ShapeDashGlide): void {
  const wings = Math.floor(state.time * 16) % 2 ? 'bee-1' : 'bee-2';
  for (const bee of bees) drawPiece(ctx, wings, bee.x, -beeAt(state, bee));
}

export function drawStretch(ctx: Draw, scene: Scene, stretch: ShapeDashStretch): void {
  const span: Span = [stretch.from, stretch.to];
  if (stretch.kind === 'stumps') drawStumps(ctx, scene, stretch);
  else if (stretch.kind === 'slope') drawSlope(ctx, scene, stretch);
  else if (stretch.kind === 'glide') drawWater(ctx, scene, [span[0] + 30, span[1] - 30]);
  else {
    drawWater(ctx, scene, span);
    if (stretch.kind === 'leaves') drawLeaves(ctx, scene, stretch);
    else drawRopes(ctx, scene, stretch);
  }
}

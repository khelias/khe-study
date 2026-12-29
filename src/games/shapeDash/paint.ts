/**
 * One frame of the run on its canvas: the boardwalk, its stretches, the gates, the squirrel and its
 * nest. The bog behind it is strips the view slides (ADR 0008).
 */
import { floorAt, stretchOf, type RunState } from '../../engine/shapeDash';
import { HANDS } from '../../engine/shapeDash/ropes';
import { clamp } from '../../utils/clamp';
import type { ShapeDashGate, ShapeDashProblem } from '../../types/game';
import { drawBits, type Bits } from './bits';
import { PLATE, TREE, type Camera } from './layout';
import { drawNest, type Nest } from './paintNest';
import { drawBees, drawStretch, drawWalk, mod } from './paintStretches';
import { BOUND, drawFrame, drawPiece, drawWaiting, FRAMES } from './pictures';

/** Of a leap: it stretches out, and reaches for the ground. */
const [OUT, DOWN] = [5, 8];
/** From a gate's middle: the bar reaches from here to the far post. */
const BOOM_X = 34;
const BOOM_Y = -28;
const BOOM_S = 0.4;
const NUT_GONE_S = 0.35;
/** How far a stretch's pictures reach past its ends, and the tree's past its middle. */
const PAST_END = 160;
const TREE_HALF = 260;

export interface Scene {
  state: RunState;
  problem: ShapeDashProblem;
  camera: Camera;
  /** The width seen. */
  width: number;
  /** Nothing moves by itself. */
  still: boolean;
  /** Plates of the gate ahead that were tried and are shut. */
  shut: readonly number[];
  /** The plate a hint points at. */
  shown: number | null;
  nest: Nest;
  bits: Bits;
}

/** A plate whose picture did not load: its name, since the question cannot be answered without it. */
function drawPlainPlate(ctx: CanvasRenderingContext2D, label: string, x: number): void {
  ctx.fillStyle = 'rgb(222 203 170)';
  ctx.beginPath();
  ctx.arc(x, -PLATE.y, PLATE.half, 0, 2 * Math.PI);
  ctx.fill();
  writeOn(ctx, label, x);
}

/** A word or number on a plate, as large as it has room for. */
function writeOn(ctx: CanvasRenderingContext2D, label: string, x: number): void {
  const size = Math.min(30, 96 / label.length);
  ctx.font = `700 ${size}px Andika, sans-serif`;
  ctx.fillStyle = 'rgb(38 50 56)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, -PLATE.y + size * 0.06);
}

/** Its shadow on the boards says how high it is; over water and grass there is none. */
function drawShadow(ctx: CanvasRenderingContext2D, { state, problem }: Scene): void {
  const stretch = stretchOf(state, problem);
  if (state.mode === 'back' || (stretch && stretch.kind !== 'stumps')) return;
  const near = Math.max(0.35, 1 - Math.max(0, state.lift) / 240);
  ctx.fillStyle = `rgb(40 25 20 / ${0.3 * near})`;
  ctx.beginPath();
  ctx.ellipse(state.x, 1, (state.mode === 'run' ? 34 : 18) * near, 4.5 * near, 0, 0, 2 * Math.PI);
  ctx.fill();
}

function drawSquirrel(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const { state, problem, still } = scene;
  const { x, lift, rise, mode, since, time } = state;
  drawShadow(ctx, scene);
  ctx.save();
  ctx.translate(x, -lift);
  // Stung: it is safe for a moment.
  if (state.safe > 0 && (still || Math.floor(state.safe * 12) % 2)) ctx.globalAlpha = 0.45;

  const idle = still ? 'stand' : 'idle';
  if (mode === 'gate' || mode === 'stand') {
    drawWaiting(ctx, idle, 1, time * 1000);
  } else if (mode === 'home') {
    const hop = still ? 0 : -6 * Math.abs(Math.sin(time * 7));
    drawWaiting(ctx, still ? 'stand' : 'sing', 1, since * 1000, hop);
  } else if (mode === 'trip' || mode === 'splash') {
    ctx.rotate(-0.25 * Math.max(0, 1 - since / 0.25));
    drawPiece(ctx, 'oops');
  } else if (mode === 'swing' || mode === 'grab') {
    ctx.translate(0, -HANDS);
    ctx.rotate(mode === 'swing' ? -state.lean : 0);
    drawPiece(ctx, 'hang', 0, HANDS);
  } else if (mode === 'glide' || state.soft) {
    ctx.rotate(-rise / 1500);
    drawPiece(ctx, 'glider');
    drawPiece(ctx, 'hang');
  } else if (mode === 'slide') {
    ctx.rotate(-state.lean);
    drawPiece(ctx, 'sled', 8, -2);
    if (state.holding) drawPiece(ctx, 'oops', 0, 3);
    else drawWaiting(ctx, idle, 1, time * 1000, 3);
  } else if (mode === 'back') {
    if (state.back.x < state.start.x) ctx.scale(-1, 1);
    drawFrame(ctx, 'run', Math.floor(since * 58) % FRAMES);
  } else if (mode === 'hop' || mode === 'fly' || lift > floorAt(problem, x) + 1) {
    ctx.rotate(mode === 'hop' ? 0 : clamp(-rise / 2600, -0.3, 0.3));
    drawFrame(ctx, 'run', rise > 0 ? OUT : DOWN);
  } else {
    ctx.rotate(-Math.atan((floorAt(problem, x + 3) - floorAt(problem, x - 3)) / 6));
    drawFrame(ctx, 'run', mod(Math.floor((x / BOUND) * FRAMES), FRAMES));
  }
  ctx.restore();
}

function drawGate(ctx: CanvasRenderingContext2D, scene: Scene, gate: ShapeDashGate, at: number) {
  const { state, still, shut, shown } = scene;
  drawPiece(ctx, 'gate', gate.x);
  gate.shapes.forEach((shape, i) => {
    const x = gate.x + (i - 1) * PLATE.step;
    ctx.save();
    if (at === state.gate && shut.includes(i)) ctx.globalAlpha = 0.35;
    if (at === state.gate && shown === i) {
      const size = 1.06 + (still ? 0 : 0.05 * Math.sin(state.time * 6));
      ctx.translate(x, -PLATE.y);
      ctx.scale(size, size);
      ctx.translate(-x, PLATE.y);
      ctx.strokeStyle = 'rgb(255 190 40)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x, -PLATE.y, PLATE.half + 2, 0, 2 * Math.PI);
      ctx.stroke();
    }
    if (!drawPiece(ctx, `plate-${shape.type}`, x)) drawPlainPlate(ctx, shape.label, x);
    else if (shape.type === 'number') writeOn(ctx, shape.label, x);
    ctx.restore();
  });
}

function drawBoom(ctx: CanvasRenderingContext2D, state: RunState, gate: ShapeDashGate, at: number) {
  const open =
    at >= state.gate
      ? 0
      : at === state.gate - 1
        ? Math.min(1, (state.time - state.opened) / BOOM_S)
        : 1;
  ctx.save();
  ctx.translate(gate.x + BOOM_X, BOOM_Y);
  ctx.rotate(-1.45 * open);
  drawPiece(ctx, 'boom', 0, -BOOM_Y);
  ctx.restore();
  drawPiece(ctx, 'boom-post', gate.x + BOOM_X);
}

function drawNuts(ctx: CanvasRenderingContext2D, { state, problem, still }: Scene, seen: Seen) {
  const { time, nuts } = state;
  for (const { id, x, y } of problem.nuts) {
    if (!seen(x - 20, x + 20)) continue;
    const gone = (time - (nuts.get(id) ?? time)) / NUT_GONE_S;
    if (gone >= 1) continue;
    ctx.globalAlpha = 1 - gone;
    drawPiece(ctx, 'nut', x, -y - 46 * gone - (still ? 0 : 2 * Math.sin(time * 3 + x)));
  }
  ctx.globalAlpha = 1;
}
type Seen = (from: number, to: number) => boolean;

export function paintRun(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const { state, problem, camera, width } = scene;
  const seen: Seen = (from, to) => to > camera.x && from < camera.x + width;
  const stretches = problem.stretches.filter(({ from, to }) =>
    seen(from - PAST_END, to + PAST_END),
  );
  const gates = [...problem.gates.entries()].filter(([, { x }]) => seen(x - 200, x + 200));
  const tree = problem.nest + TREE;

  drawWalk(ctx, scene);
  for (const stretch of stretches) drawStretch(ctx, scene, stretch);
  if (seen(tree - TREE_HALF, tree + TREE_HALF)) drawNest(ctx, scene, tree);
  for (const [at, gate] of gates) drawGate(ctx, scene, gate, at);
  drawNuts(ctx, scene, seen);
  for (const stretch of stretches) if (stretch.kind === 'glide') drawBees(ctx, state, stretch);
  drawSquirrel(ctx, scene);
  for (const [at, gate] of gates) drawBoom(ctx, state, gate, at);
  drawBits(ctx, scene.bits);
}

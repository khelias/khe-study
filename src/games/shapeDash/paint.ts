/**
 * One frame of the run on its canvas: the boardwalk, what lies on it, the gates and the squirrel. The
 * bog behind and before it are strips the view slides (ADR 0008).
 */
import { BOARD, type RunState } from '../../engine/shapeDash';
import type { ShapeDashObstacleType, ShapeDashProblem, ShapeDashShape } from '../../types/game';
import { PLATE } from './layout';
import { drawPiece, type PieceName } from './pictures';

const BEAM = 114;
/** The walk's units to one picture of the bound. */
const STRIDE = 15;
const FRAMES: readonly PieceName[] = ['run-1', 'run-2', 'run-3', 'run-4', 'run-5', 'run-6'];
const PLANKS: readonly PieceName[] = ['plank-1', 'plank-2', 'plank-3', 'plank-4', 'plank-5'];
const OBSTACLES: Record<Exclude<ShapeDashObstacleType, 'gap'>, PieceName> = {
  stump: 'stump',
  tallStump: 'stump-tall',
  boulder: 'boulder',
  branch: 'branch',
};
/** From a gate's middle: the bar reaches from here to the far post. */
const BOOM_X = 34;
const BOOM_Y = -28;
const BOOM_S = 0.4;
const NUT_GONE_S = 0.35;

export interface Scene {
  state: RunState;
  problem: ShapeDashProblem;
  /** The world's `x` at the left edge, and the width seen. */
  camera: number;
  width: number;
  /** Nothing moves by itself. */
  still: boolean;
  /** Plates of the gate ahead that were tried and are shut. */
  shut: readonly number[];
  /** The plate a hint points at. */
  shown: number | null;
}

const mod = (a: number, n: number): number => ((a % n) + n) % n;

function drawWalk(ctx: CanvasRenderingContext2D, { problem, camera, width }: Scene): void {
  const holes = new Set(
    problem.obstacles
      .filter((obstacle) => obstacle.type === 'gap')
      .flatMap(({ x }) => [Math.round(x / BOARD) - 1, Math.round(x / BOARD)]),
  );
  const shade = ctx.createLinearGradient(0, 12, 0, 46);
  shade.addColorStop(0, 'rgb(22 44 34 / 0.55)');
  shade.addColorStop(1, 'rgb(22 44 34 / 0)');
  ctx.fillStyle = shade;
  ctx.fillRect(camera, 12, width, 34);
  for (let i = Math.floor(camera / BEAM) - 1; i * BEAM < camera + width + BEAM; i++)
    drawPiece(ctx, 'beam', (i + 0.5) * BEAM);
  for (let i = Math.floor(camera / BOARD) - 1; i * BOARD < camera + width; i++)
    if (!holes.has(i)) drawPiece(ctx, PLANKS[mod(i, 5)]!, (i + 0.5) * BOARD);
}

const SIDES: Record<ShapeDashShape, number> = {
  triangle: 3,
  square: 4,
  pentagon: 5,
  hexagon: 6,
  circle: 48,
};

/** A plate whose picture did not load: the question cannot be answered without its shape. */
function drawPlainPlate(ctx: CanvasRenderingContext2D, shape: ShapeDashShape, x: number): void {
  const sides = SIDES[shape];
  ctx.fillStyle = 'rgb(222 203 170)';
  ctx.beginPath();
  ctx.arc(x, -PLATE.y, PLATE.half, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = 'rgb(45 98 184)';
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    // A side lies level at the foot.
    const turn = Math.PI / 2 + ((2 * i + 1) * Math.PI) / sides;
    ctx.lineTo(x + 20 * Math.cos(turn), -PLATE.y + 20 * Math.sin(turn));
  }
  ctx.fill();
}

function drawSquirrel(ctx: CanvasRenderingContext2D, { state, still }: Scene): void {
  const { x, lift, rise, mode, since, time } = state;
  const standing = mode === 'gate' || mode === 'stumble';
  // Its shadow on the boards says how high it is.
  const near = Math.max(0.35, 1 - lift / 240);
  ctx.fillStyle = `rgb(40 25 20 / ${0.3 * near})`;
  ctx.beginPath();
  ctx.ellipse(x, 1, (standing ? 18 : 34) * near, 4.5 * near, 0, 0, 2 * Math.PI);
  ctx.fill();

  ctx.save();
  ctx.translate(x, -lift);
  if (mode === 'gate') drawPiece(ctx, 'wait', 0, still ? 0 : -Math.abs(Math.sin(time * 2.4)) * 1.5);
  else if (mode === 'stumble') {
    ctx.rotate(-0.25 * Math.max(0, 1 - since / 0.25));
    drawPiece(ctx, 'oops');
  } else if (mode === 'back') {
    ctx.scale(-1, 1);
    drawPiece(ctx, FRAMES[Math.floor(since * 22) % 6]!);
  } else if (lift > 0) {
    ctx.rotate(Math.max(-0.28, Math.min(0.28, -rise / 2600)));
    drawPiece(ctx, 'run-1');
  } else drawPiece(ctx, FRAMES[mod(Math.floor(x / STRIDE), 6)]!);
  ctx.restore();
}

export function paintRun(ctx: CanvasRenderingContext2D, scene: Scene): void {
  const { state, problem, camera, width, still, shut, shown } = scene;
  const { time, nuts } = state;
  const seen = (x: number, half = 130) => x > camera - half && x < camera + width + half;

  drawWalk(ctx, scene);
  for (const { x, type } of problem.obstacles)
    if (type !== 'gap' && seen(x)) drawPiece(ctx, OBSTACLES[type], x);
  for (const { x } of problem.mushrooms) if (seen(x)) drawPiece(ctx, 'mushroom', x);

  problem.gates.forEach((gate, at) => {
    if (!seen(gate.x)) return;
    drawPiece(ctx, 'gate', gate.x);
    gate.shapes.forEach((shape, i) => {
      const x = gate.x + (i - 1) * PLATE.step;
      ctx.save();
      if (at === state.gate && shut.includes(i)) ctx.globalAlpha = 0.35;
      if (at === state.gate && shown === i) {
        const size = 1.06 + (still ? 0 : 0.05 * Math.sin(time * 6));
        ctx.translate(x, -PLATE.y);
        ctx.scale(size, size);
        ctx.translate(-x, PLATE.y);
        ctx.strokeStyle = 'rgb(255 190 40)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(x, -PLATE.y, PLATE.half + 2, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (!drawPiece(ctx, `plate-${shape.type}`, x)) drawPlainPlate(ctx, shape.type, x);
      ctx.restore();
    });
  });

  for (const nut of problem.nuts) {
    if (!seen(nut.x, 20)) continue;
    const gone = (time - (nuts.get(nut.id) ?? time)) / NUT_GONE_S;
    if (gone >= 1) continue;
    ctx.globalAlpha = 1 - gone;
    drawPiece(ctx, 'nut', nut.x, -nut.y - 46 * gone - (still ? 0 : 2 * Math.sin(time * 3 + nut.x)));
    ctx.globalAlpha = 1;
  }

  drawSquirrel(ctx, scene);

  problem.gates.forEach((gate, at) => {
    if (!seen(gate.x, 200)) return;
    const open =
      at >= state.gate
        ? 0
        : at === state.gate - 1
          ? Math.min(1, (time - state.opened) / BOOM_S)
          : 1;
    ctx.save();
    ctx.translate(gate.x + BOOM_X, 0);
    ctx.translate(0, BOOM_Y);
    ctx.rotate(-1.45 * open);
    drawPiece(ctx, 'boom', 0, -BOOM_Y);
    ctx.restore();
    drawPiece(ctx, 'boom-post', gate.x + BOOM_X);
  });
}

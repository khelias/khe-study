/**
 * Where the walk lies on a screen and what the camera sees. The run has units of its own; `scale` is
 * a screen's pixels to one of them.
 */
import { isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import { GATE_HALF, type RunState } from '../../engine/shapeDash';
import { clamp } from '../../utils/clamp';
import type { ShapeDashProblem } from '../../types/game';
import { STRIP } from './pictures';

/** The gate's height over the boards, and the air a rope or a glide is seen in. */
const GATE_HEIGHT = 192;
const AIR = 330;
/** The least width that shows what comes in time to jump. */
const AHEAD = 340;
/** From the squirrel's middle to the tip of its tail when it runs. */
const TAIL = 98;
/** Under the bar: the prompt's strip. */
const PROMPT = 54;
const LEAST = 0.75;
const MOST = 2.1;
/** How long the camera takes its time after a gate opens. */
const AFTER_GATE_S = 1.2;

/** A plate's disc: from the gate's middle, over the boards, and half its width. */
export const PLATE = { step: 62, y: 124, half: 32 };
/** From where the squirrel stops at home to the middle of its tree. */
export const TREE = 90;

export interface RunFit {
  scale: number;
  /** The boards' top, from the screen's top, while the camera is down. */
  ground: number;
  /** What the camera sees, in units: the width, and the height over the boards under the prompt. */
  width: number;
  above: number;
}

/** The world's `x` at the screen's left edge, and how high the camera has risen. */
export interface Camera {
  x: number;
  up: number;
}

export function fitRun(screen: { width: number }, safe: Room): RunFit {
  const ground = safe.top + safe.height * (isLow(safe) ? 0.84 : 0.68);
  const room = ground - safe.top;
  const prompt = PROMPT + promptExtra(safe);
  const scale = clamp(
    Math.min(screen.width / AHEAD, room / AIR, (room - prompt) / GATE_HEIGHT),
    LEAST,
    MOST,
  );
  return { scale, ground, width: screen.width / scale, above: (room - prompt) / scale };
}

/** How far from the screen's left edge the squirrel runs, in units. */
export const runsAt = ({ width }: RunFit): number => clamp(width * 0.26, TAIL, 260);

/** Where the camera wants to be, and how fast it goes there. */
function wanted(fit: RunFit, state: RunState, problem: ShapeDashProblem) {
  const { width } = fit;
  const gate = problem.gates[state.gate];
  if (!gate) {
    // On the way home the squirrel stays in the picture; there the tree and its nuts get the room.
    const home = problem.nest + TREE - Math.max(width * 0.35, 0.5 * width - 90);
    return state.mode === 'home'
      ? { x: home, pace: 4 }
      : { x: Math.min(home, state.x - TAIL), pace: 9 };
  }
  if (state.x > gate.x - GATE_HALF) return { x: gate.x - width / 2, pace: 4 };
  if (state.mode === 'grab' || state.mode === 'swing' || state.mode === 'fly') {
    return { x: state.x - width * 0.33, pace: state.mode === 'swing' ? 4 : 9 };
  }
  const slow = state.gate > 0 && state.time - state.opened < AFTER_GATE_S;
  return { x: state.x - runsAt(fit), pace: slow ? 4 : 9 };
}

/** Moves the camera after the squirrel; with `still` it rises no more than it has to. */
export function follow(
  camera: Camera,
  fit: RunFit,
  state: RunState,
  problem: ShapeDashProblem,
  dt: number,
  still: boolean,
): void {
  const { x, pace } = wanted(fit, state, problem);
  const over = still ? 75 : state.mode === 'glide' ? 150 : 110;
  const up = Math.max(0, state.lift + over - fit.above);
  camera.x += (x - camera.x) * Math.min(1, dt * pace);
  camera.up += (up - camera.up) * Math.min(1, dt * 5);
}

/** Where the camera starts: at once where it wants to be. */
export function cameraFor(fit: RunFit, state: RunState, problem: ShapeDashProblem): Camera {
  return { x: wanted(fit, state, problem).x, up: 0 };
}

/**
 * Where the `i`-th picture of a strip that goes by at `rate` of the walk's speed lies, from the
 * screen's left edge in units.
 */
export function stripAt(i: number, cameraX: number, rate: number): number {
  const gone = (cameraX * rate) / STRIP.width;
  return (i - (gone - Math.floor(gone))) * STRIP.width;
}

/** The `i`-th plate's button, in pixels from the gate's foot. */
export function placePlate(fit: RunFit, i: number): { left: number; top: number; size: number } {
  const size = 2 * PLATE.half * fit.scale;
  return {
    left: (i - 1) * PLATE.step * fit.scale - size / 2,
    top: -PLATE.y * fit.scale - size / 2,
    size,
  };
}

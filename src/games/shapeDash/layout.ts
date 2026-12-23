/**
 * Where the walk lies on a screen and what the camera sees. The run has units of its own; `scale` is
 * a screen's pixels to one of them.
 */
import { LOW_HEIGHT } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import { BODY, GATE_STOP, smooth } from '../../engine/shapeDash';
import type { ShapeDashGate } from '../../types/game';
import { STRIP } from './pictures';

/** The gate with its beam, and its height over the boards. */
const GATE = { width: 236, height: 192 };
/** From the squirrel's middle to the tip of its tail when it runs. */
const TAIL = 98;
/** Under the bar: the prompt's strip. */
const PROMPT = 54;
/** The camera moves over to a gate's middle, and back, on this much of the way. */
const PAN = 420;
const LEAST = 0.9;
const MOST = 2.2;

/** A plate's disc: from the gate's middle, over the boards, and half its width. */
export const PLATE = { step: 62, y: 124, half: 32 };

export interface RunFit {
  scale: number;
  /** The boards' top, from the screen's top. */
  ground: number;
  /** The width the camera sees, in units. */
  width: number;
  /** The squirrel's middle from the left edge, in units, while it runs and at a gate. */
  runAt: number;
  gateAt: number;
}

export function fitRun(screen: { width: number }, safe: Room, speed: number): RunFit {
  const low = safe.height < LOW_HEIGHT;
  const ground = safe.top + safe.height * (low ? 0.86 : 0.68);
  const scale = Math.min(
    MOST,
    Math.max(
      LEAST,
      Math.min(
        // A second and a quarter of the way ahead, which is time to see and jump.
        screen.width / (speed * 1.25 + TAIL),
        screen.width / GATE.width,
        (ground - safe.top - PROMPT) / GATE.height,
      ),
    ),
  );
  const width = screen.width / scale;
  return {
    scale,
    ground,
    width,
    runAt: Math.max(TAIL, Math.min(width * 0.2, 190)),
    gateAt: width / 2 - GATE_STOP,
  };
}

/** The world's `x` at the screen's left edge, for the squirrel at `x`. */
export function cameraAt(fit: RunFit, gates: readonly ShapeDashGate[], x: number): number {
  const nearest = Math.min(...gates.map((gate) => Math.abs(gate.x - GATE_STOP - x)), PAN);
  return x - (fit.runAt + (fit.gateAt - fit.runAt) * smooth(1 - nearest / PAN));
}

/**
 * Where the `i`-th picture of a strip that goes by at `rate` of the walk's speed lies, from the
 * screen's left edge in units. With `still` the bog stands with the walk, without parallax.
 */
export function stripAt(i: number, camera: number, rate: number, still: boolean): number {
  const gone = (camera * (still ? 1 : rate)) / STRIP.width;
  return (i - (gone - Math.floor(gone))) * STRIP.width;
}

/** Where the plates' buttons lie on the screen when the run stands at `gate`. */
export function placePlates(
  fit: RunFit,
  gates: readonly ShapeDashGate[],
  gate: ShapeDashGate,
): { left: number; top: number; size: number }[] {
  const camera = cameraAt(fit, gates, gate.x - GATE_STOP);
  const size = 2 * PLATE.half * fit.scale;
  return gate.shapes.map((_, i) => ({
    left: (gate.x + (i - 1) * PLATE.step - camera) * fit.scale - size / 2,
    top: fit.ground - PLATE.y * fit.scale - size / 2,
    size,
  }));
}

/** How high the squirrel can get, with its ears: two jumps, or a jump off a mushroom. */
export const REACH = 290 + BODY;

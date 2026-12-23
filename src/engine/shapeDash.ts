/**
 * Kujundite jooks: how the squirrel moves along the walk, what it runs into and where it stops.
 * Pure. Lengths are the run's own units, heights are over the boards, and `x` is a thing's middle.
 */
import type { ShapeDashObstacleType, ShapeDashProblem } from '../types/game';

/** The squirrel's body, which is what runs into things; its tail does not. */
export const BODY = 42;
/** A touch this deep at an edge is let go. */
const FORGIVEN = 6;
const GRAVITY = 2000;
const JUMP = 670;
const BOUNCE = 800;
/** Seconds from the boards back to the boards. */
export const JUMP_S = (2 * JUMP) / GRAVITY;
export const BOUNCE_S = (2 * BOUNCE) / GRAVITY;

/** One board of the walk; a gap is two boards missing. */
export const BOARD = 22.8;
/** Where the squirrel waits, before the gate's middle. */
export const GATE_STOP = 57;
/** From a gate's middle to past its far post. */
export const GATE_HALF = 116;

/** How wide and high an obstacle is, and how far over the boards it hangs. */
const SIZES: Record<ShapeDashObstacleType, { width: number; height: number; over: number }> = {
  stump: { width: 24, height: 24, over: 0 },
  // Only feet on the boards fall in.
  gap: { width: 24, height: 14, over: 0 },
  tallStump: { width: 24, height: 40, over: 0 },
  boulder: { width: 32, height: 34, over: 0 },
  branch: { width: 24, height: 36, over: 52 },
};
const MUSHROOM = 40;
const NUT_REACH = 30;

/** What a nut and a right gate earn. */
export const NUT_POINTS = 20;
export const GATE_POINTS = 200;

const STUMBLE_S = 0.8;
const BACK_S = 0.7;

export interface RunState {
  x: number;
  /** The feet over the boards, and how fast they rise. */
  lift: number;
  rise: number;
  /** A second jump in the air is left. */
  again: boolean;
  /** `back` is the way from a stumble to the last gate. */
  mode: 'run' | 'gate' | 'stumble' | 'back';
  /** The gate ahead; past the last one the run goes on until the round's end screen. */
  gate: number;
  /** When the last gate opened, on `time`. */
  opened: number;
  /** Seconds the run has gone on, and when each nut was taken. */
  time: number;
  nuts: Map<string, number>;
  /** Seconds in this mode. */
  since: number;
  /** Where it stumbled. */
  fell: number;
}

export type RunEvent = 'jump' | 'bounce' | 'land' | 'stumble' | 'gate' | 'go' | 'nut';

/** From 0 to 1, slow at both ends. */
export const smooth = (part: number): number => {
  const p = Math.min(1, Math.max(0, part));
  return p * p * (3 - 2 * p);
};

export const startRun = (): RunState => ({
  x: 0,
  lift: 0,
  rise: 0,
  again: true,
  mode: 'run',
  gate: 0,
  opened: 0,
  time: 0,
  nuts: new Map(),
  since: 0,
  fell: 0,
});

/** The last gate passed, or the run's start. */
const restart = (state: RunState, problem: ShapeDashProblem): number => {
  const gate = problem.gates[state.gate - 1];
  return gate ? gate.x - GATE_STOP : 0;
};

const go = (state: RunState, mode: RunState['mode']): void => {
  state.mode = mode;
  state.since = 0;
};

/** The right shape is picked: the gate opens and the run goes on. */
export function openGate(state: RunState): void {
  if (state.mode !== 'gate') return;
  state.gate += 1;
  state.opened = state.time;
  go(state, 'run');
}

export function runsInto(
  problem: ShapeDashProblem,
  { x, lift }: Pick<RunState, 'x' | 'lift'>,
): boolean {
  return problem.obstacles.some((obstacle) => {
    const { width, height, over } = SIZES[obstacle.type];
    return (
      Math.abs(obstacle.x - x) < (BODY + width) / 2 - 2 * FORGIVEN &&
      lift < over + height - 2 * FORGIVEN &&
      lift + BODY > over + 2 * FORGIVEN
    );
  });
}

const reaches = (state: RunState, nut: { x: number; y: number }): boolean => {
  const dx = Math.max(0, Math.abs(nut.x - state.x) - BODY / 3);
  const dy = Math.max(0, state.lift - nut.y, nut.y - state.lift - BODY);
  return dx * dx + dy * dy < NUT_REACH * NUT_REACH;
};

/** Up and down; true when the feet touch the boards again. */
function fall(state: RunState, dt: number): boolean {
  if (state.lift === 0 && state.rise <= 0) return false;
  state.rise -= GRAVITY * dt;
  state.lift += state.rise * dt;
  if (state.lift > 0) return false;
  state.lift = 0;
  state.rise = 0;
  state.again = true;
  return true;
}

/** Moves the run on by `dt` seconds, changing `state`, and says what happened. */
export function stepRun(
  state: RunState,
  problem: ShapeDashProblem,
  dt: number,
  jump: boolean,
): RunEvent[] {
  const events: RunEvent[] = [];
  state.since += dt;
  state.time += dt;

  if (state.mode === 'gate') return events;
  if (state.mode === 'stumble') {
    fall(state, dt);
    if (state.since >= STUMBLE_S) go(state, 'back');
    return events;
  }
  if (state.mode === 'back') {
    const part = state.since / BACK_S;
    state.lift = 0;
    state.rise = 0;
    state.again = true;
    state.x = state.fell + (restart(state, problem) - state.fell) * smooth(part);
    if (part >= 1) {
      go(state, 'run');
      events.push('go');
    }
    return events;
  }

  const stop = (problem.gates[state.gate]?.x ?? Infinity) - GATE_STOP;
  state.x = Math.min(stop, state.x + problem.scrollSpeed * dt);

  const grounded = state.lift === 0;
  if (jump && (grounded || state.again) && state.x < stop) {
    state.again = grounded;
    state.rise = JUMP;
    events.push('jump');
  } else if (
    grounded &&
    problem.mushrooms.some(({ x }) => Math.abs(x - state.x) < (BODY / 2 + MUSHROOM) / 2)
  ) {
    state.rise = BOUNCE;
    events.push('bounce');
  }
  if (fall(state, dt)) events.push('land');

  for (const nut of problem.nuts) {
    if (state.nuts.has(nut.id) || !reaches(state, nut)) continue;
    state.nuts.set(nut.id, state.time);
    events.push('nut');
  }

  if (runsInto(problem, state)) {
    state.fell = state.x;
    go(state, 'stumble');
    events.push('stumble');
  } else if (state.x === stop && state.lift === 0) {
    go(state, 'gate');
    events.push('gate');
  }
  return events;
}

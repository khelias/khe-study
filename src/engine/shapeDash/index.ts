/**
 * Kujundite jooks: a run of five stretches with a move of their own, a gate after each, and the nest
 * at the end. Pure; each stretch has a file here.
 */
import type { ShapeDashProblem, ShapeDashStretch } from '../../types/game';
import { comeToGlide, stepGlide } from './glide';
import { comeToLeaves, stepLeaves } from './leaves';
import { comeToRopes, stepRopes } from './ropes';
import { atTop, comeToSlope, grassAt, stepSlope } from './slope';
import {
  go,
  nutsInHand,
  startRun,
  type RunEvent,
  type RunState,
  type Step,
  type Touch,
} from './state';
import { meetThings } from './stumps';
import { smooth } from '../../utils/smooth';

export { nutsInHand, startRun };
export type { RunEvent, RunState, Touch };

const GRAVITY = 2000;
const SOFT_GRAVITY = 520;
const JUMP = 670;
const SECOND_JUMP = 560;

/** One board of the walk; a gap is two boards missing. */
export const BOARD = 22.8;
/** Where the squirrel waits, before the gate's middle. */
export const GATE_STOP = 57;
/** From a gate's middle to past its far post. */
export const GATE_HALF = 116;
/** The last gate open, the squirrel is home in this time at every level. */
export const HOME_S = 1;

/** What a nut and a right gate earn. */
export const NUT_POINTS = 20;
export const GATE_POINTS = 200;
const NUT_REACH = { across: 34, up: 38 };

/** A frame longer than this is taken in parts, so a rope or a leaf is not passed by. */
const STEP_S = 1 / 60;

/** How long a fall is seen, and the way back from it. */
const FALLEN_S = 0.5;
const BACK_S = 0.45;
const BACK_UP = 90;

/** The right shape is picked: the gate opens and the run goes on. */
export function openGate(state: RunState): void {
  if (state.mode !== 'gate') return;
  state.gate += 1;
  state.opened = state.time;
  go(state, 'run');
}

/** The ground under `x`: the boards, or the grass of a slope. */
export function floorAt(problem: ShapeDashProblem, x: number): number {
  const slope = problem.stretches.find(
    (one) => one.kind === 'slope' && x >= one.from && x <= one.to,
  );
  return slope?.kind === 'slope' ? grassAt(slope, x) : 0;
}

/** The stretch the squirrel is in, or undefined between two. */
export function stretchOf(
  state: RunState,
  problem: ShapeDashProblem,
): ShapeDashStretch | undefined {
  const stretch = problem.stretches[state.stretch];
  const inIt =
    stretch && (state.x >= stretch.from || state.mode === 'swing' || state.mode === 'grab');
  return inIt ? stretch : undefined;
}

/** On the boards: it runs by itself, and a press is a jump. */
function stepRun(step: Step): void {
  const { state, problem, dt, pressed, say } = step;
  const gate = problem.gates[state.gate];
  const stop = gate ? gate.x - GATE_STOP : problem.nest;
  const last = problem.gates[problem.gates.length - 1]?.x ?? 0;
  const speed = gate
    ? problem.scrollSpeed
    : Math.max(problem.scrollSpeed, (problem.nest - last + GATE_STOP) / HOME_S);

  if (pressed && gate && state.jumps < 2 && state.x < stop) {
    state.rise = state.jumps === 0 ? JUMP : SECOND_JUMP;
    state.jumps += 1;
    state.lift += 0.1;
    say('jump');
  }
  const stretch = problem.stretches[state.stretch];
  // In the air it comes down on the shore, not over the leaves.
  const shore = stretch?.kind === 'leaves' && state.x <= stretch.from ? stretch.from : Infinity;
  state.x = Math.min(stop, shore, state.x + speed * dt);
  const floor = floorAt(problem, state.x);
  const inAir = state.lift > floor || state.rise > 0;
  state.rise -= (state.soft ? SOFT_GRAVITY : GRAVITY) * dt;
  state.lift += state.rise * dt;
  if (state.lift <= floor) {
    state.lift = floor;
    state.rise = 0;
    state.jumps = 0;
    state.soft = false;
    if (inAir) say('land');
  }

  if (stretch && state.x >= stretch.to) state.stretch += 1;
  else if (stretch && state.x >= stretch.from) {
    if (stretch.kind === 'stumps') meetThings(step, stretch);
    else if (stretch.kind === 'leaves' && state.lift === 0) comeToLeaves(state, stretch);
    else if (stretch.kind === 'ropes') comeToRopes(step);
    else if (stretch.kind === 'slope' && atTop(stretch, state.x)) comeToSlope(state, speed);
    else if (stretch.kind === 'glide') comeToGlide(step);
  }
  if (state.mode === 'run' && state.x === stop && state.lift === 0) {
    state.holding = false;
    go(state, gate ? 'gate' : 'home');
    say(gate ? 'gate' : 'home');
  }
}

function goBack(state: RunState): void {
  if (state.mode !== 'back') {
    state.lift = state.mode === 'splash' ? -20 - 30 * smooth(state.since * 4) : state.lift;
    if (state.since < FALLEN_S) return;
    state.start = { x: state.x, lift: state.lift };
    go(state, 'back');
    return;
  }
  const part = smooth(state.since / BACK_S);
  const { back, start } = state;
  state.x = start.x + (back.x - start.x) * part;
  state.lift = start.lift + (back.lift - start.lift) * part + 4 * BACK_UP * part * (1 - part);
  if (part < 1) return;
  state.lift = back.lift;
  state.rise = 0;
  state.jumps = 0;
  go(state, back.mode);
}

function takeNuts({ state, problem, say }: Step): void {
  if (state.mode === 'splash' || state.mode === 'trip' || state.mode === 'back') return;
  const middle = state.lift + (state.mode === 'run' || state.mode === 'hop' ? 26 : 36);
  for (const nut of problem.nuts) {
    if (Math.abs(nut.x - state.x) > NUT_REACH.across || state.nuts.has(nut.id)) continue;
    if (Math.abs(nut.y - middle) > NUT_REACH.up) continue;
    state.nuts.set(nut.id, state.time);
    say('nut');
  }
}

/** Moves the run on by a frame of `dt` seconds, changing `state`, and says what happened. */
export function moveRun(
  state: RunState,
  problem: ShapeDashProblem,
  dt: number,
  touch: Touch,
): RunEvent[] {
  const events: RunEvent[] = [];
  const parts = Math.max(1, Math.ceil(dt / STEP_S - 0.01));
  for (let part = 0; part < parts; part++) {
    movePart(
      state,
      problem,
      dt / parts,
      { ...touch, pressed: touch.pressed && part === 0 },
      events,
    );
  }
  return events;
}

function movePart(
  state: RunState,
  problem: ShapeDashProblem,
  dt: number,
  touch: Touch,
  events: RunEvent[],
): void {
  state.since += dt;
  state.time += dt;
  if (state.mode === 'gate' || state.mode === 'home') return;

  state.safe = Math.max(0, state.safe - dt);
  // A finger that came down before this stretch, at a gate or on a sheet, holds nothing here.
  state.holding = touch.pressed || (touch.down && state.holding);
  const step: Step = {
    state,
    problem,
    dt,
    pressed: touch.pressed,
    say: (event) => events.push(event),
  };

  const stretch = problem.stretches[state.stretch];
  if (state.mode === 'run') stepRun(step);
  else if (state.mode === 'trip' || state.mode === 'splash' || state.mode === 'back') goBack(state);
  else if (stretch?.kind === 'leaves') stepLeaves(step, stretch);
  else if (stretch?.kind === 'ropes') stepRopes(step, stretch);
  else if (stretch?.kind === 'slope') stepSlope(step, stretch);
  else if (stretch?.kind === 'glide') stepGlide(step, stretch);
  takeNuts(step);
}

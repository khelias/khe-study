import { openGate, moveRun, type RunEvent, type RunState } from '../engine/shapeDash';
import { depthOf } from '../engine/shapeDash/leaves';
import { ropeAngle, ropeSpeed } from '../engine/shapeDash/ropes';
import { steepAt } from '../engine/shapeDash/slope';
import { thingAt } from '../engine/shapeDash/stumps';
import type { RngFunction, ShapeDashProblem } from '../types/game';

interface Player {
  /** Seconds a tap comes late, about; a child's is 0.25 to 0.4. */
  late: number;
  rng: RngFunction;
  /** On the slope: as it should be, or always or never held. */
  slope?: 'right' | 'always' | 'never';
}

/** Plays Kujundite jooks as a child who has the idea does. */
export function createRunPlayer({ late, rng, slope = 'right' }: Player) {
  let due: number | null = null;
  let held = false;
  let deep = 1;

  /** Whether now is the moment to tap. */
  const wantsTap = (state: RunState, problem: ShapeDashProblem): boolean => {
    const stretch = problem.stretches[state.stretch];
    if (stretch?.kind === 'stumps' && state.mode === 'run' && state.jumps === 0) {
      const next = stretch.things.findIndex(
        ({ type }, i) =>
          type !== 'mushroom' && type !== 'branch' && thingAt(state, stretch, i) > state.x,
      );
      if (next < 0) return false;
      const near = stretch.things[next]!.type === 'boulder' ? 0.57 : 0.42;
      return thingAt(state, stretch, next) - state.x < near * problem.scrollSpeed;
    }
    if (stretch?.kind === 'leaves' && state.mode === 'stand') {
      const leaf = stretch.leaves[state.on + 1];
      if (!leaf?.dives) return true;
      // A diving one is hopped on when it has just come up.
      const before = deep;
      deep = depthOf(state, stretch, state.on + 1);
      return deep < 0.1 && before >= 0.1;
    }
    if (stretch?.kind === 'ropes' && state.mode === 'swing') {
      return ropeSpeed(state) > 0 && ropeAngle(state, stretch, state.on) > 0.2;
    }
    return false;
  };

  const wantsHold = (state: RunState, problem: ShapeDashProblem): boolean => {
    const stretch = problem.stretches[state.stretch];
    if (stretch?.kind === 'slope' && state.mode === 'slide') {
      return slope === 'right' ? steepAt(stretch, state.x) < 0 : slope === 'always';
    }
    if (stretch?.kind === 'glide' && state.mode === 'glide') {
      return state.lift + 36 < 150 + 82 * Math.sin((state.x - stretch.from + 60) / 150);
    }
    return false;
  };

  return (state: RunState, problem: ShapeDashProblem) => {
    if (due === null && wantsTap(state, problem)) {
      due = state.time + Math.max(0, late * (rng() * 1.6 - 0.3));
    }
    const hold = wantsHold(state, problem);
    const tap = due !== null && state.time >= due;
    if (tap) due = null;
    const pressed = tap || (hold && !held);
    held = hold;
    return { down: hold || tap, pressed };
  };
}

/** Plays a whole run, or gives up after `most` seconds; the right shape is picked at every gate. */
export function playRun(
  state: RunState,
  problem: ShapeDashProblem,
  player: ReturnType<typeof createRunPlayer>,
  { dt = 1 / 60, most = 400 } = {},
): RunEvent[] {
  const events: RunEvent[] = [];
  while (state.mode !== 'home' && state.time < most) {
    if (state.mode === 'gate') openGate(state);
    events.push(...moveRun(state, problem, dt, player(state, problem)));
  }
  return events;
}

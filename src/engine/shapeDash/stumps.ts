/** Stumps, holes in the boards and what else is jumped over. */
import type { ShapeDashStumps, ShapeDashThingType } from '../../types/game';
import { fall, type RunState, type Step } from './state';

/** The squirrel's body, which is what runs into things; its tail does not. */
const BODY = 42;
const FEET = 14;
/** A touch this deep at an edge is let go. */
const FORGIVEN = 6;
/** Half the width of a thing, its height, and how far over the boards it hangs. */
const SIZES: Record<Exclude<ShapeDashThingType, 'mushroom' | 'gap'>, readonly number[]> = {
  stump: [12, 24, 0],
  tallStump: [12, 40, 0],
  boulder: [15, 32, 0],
  branch: [9, 36, 52],
};
const HOLE = 15;
const MUSHROOM = { half: 24, height: 28 };
const BOUNCE = 860;
/** A boulder sets off when the squirrel is this near, and rolls this fast. */
const ROLLS_AT = 330;
const ROLL = 75;
/** How far before a thing a fall goes back to, and how long the boulder then waits. */
const BACK = 170;
const WAITS_S = 1.4;

/** Where a thing is now; a boulder comes nearer. */
export function thingAt(state: RunState, stretch: ShapeDashStumps, i: number): number {
  const thing = stretch.things[i];
  if (!thing) return 0;
  const started = state.rolling.get(i);
  return started === undefined ? thing.x : thing.x - ROLL * Math.max(0, state.time - started);
}

/** After a step on the boards: what the squirrel has run into. */
export function meetThings(step: Step, stretch: ShapeDashStumps): void {
  const { state, say } = step;
  for (const [i, thing] of stretch.things.entries()) {
    if (thing.type === 'boulder' && !state.rolling.has(i) && thing.x - state.x < ROLLS_AT) {
      state.rolling.set(i, state.time);
    }
    const away = Math.abs(thingAt(state, stretch, i) - state.x);
    if (thing.type === 'mushroom') {
      if (state.rise <= 0 && state.lift < MUSHROOM.height + 2 && away < MUSHROOM.half) {
        state.lift = MUSHROOM.height;
        state.rise = BOUNCE;
        state.jumps = 1;
        say('bounce');
      }
      continue;
    }
    if (thing.type === 'gap') {
      if (state.lift > 0 || away >= HOLE) continue;
    } else {
      const [half = 0, height = 0, over = 0] = SIZES[thing.type];
      const under = over > 0 && state.lift + BODY <= over + 2 * FORGIVEN;
      if (away >= half + FEET || state.lift >= over + height - FORGIVEN || under) continue;
      if (thing.type === 'boulder') state.rolling.set(i, state.time + WAITS_S);
    }
    // Those ahead would else roll on meanwhile, up to where the squirrel lands from its next jump.
    for (const other of state.rolling.keys()) if (other > i) state.rolling.delete(other);
    fall(step, thing.type === 'gap' ? 'splash' : 'trip', {
      x: Math.max(stretch.from - 60, thing.x - BACK),
      lift: 0,
      mode: 'run',
    });
    return;
  }
}

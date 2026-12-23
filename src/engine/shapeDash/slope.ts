/**
 * Down a grassy slope on a leaf. Held on the way down the squirrel gains speed and gathers a leap;
 * let go on the way up, it flies off just before the top.
 */
import type { ShapeDashSlope } from '../../types/game';
import { go, goRun, type RunState, type Step } from './state';
import { clamp } from '../../utils/clamp';
import { smooth } from '../../utils/smooth';

/** The slope as `art/run.py` draws it: the climb, waves that go down a step each, and the way out. */
export const SLOPE = { climb: 330, wave: 330, step: 35, dip: 68, out: 60 };
/** Down pull: held, in the air and on the grass. */
const PULL = { held: 1500, air: 700, grass: 520 };
const SPEED = { least: 165, most: 640 };
const DRAG = 0.12;
/** What holding on costs on the way up. */
const BRAKE = 900;

export const slopeLength = (waves: number): number => SLOPE.climb + waves * SLOPE.wave + SLOPE.out;

/** The grass over the boards at `x`. */
export function grassAt(
  { from, waves }: Pick<ShapeDashSlope, 'from' | 'waves'>,
  x: number,
): number {
  const { climb, wave, step, dip } = SLOPE;
  const high = waves * step;
  const along = x - from;
  if (along < climb) {
    const p = Math.max(0, along / climb);
    return high * smooth(p) - (step / wave) * climb * (p ** 3 - p ** 2);
  }
  const at = (along - climb) / wave;
  if (at >= waves) return 0;
  return high - step * at - (dip / 2) * (1 - Math.cos(2 * Math.PI * at));
}

/** How steep the grass is at `x`; the way up is over 0. */
export const steepAt = (stretch: ShapeDashSlope, x: number): number =>
  (grassAt(stretch, x + 2) - grassAt(stretch, x - 2)) / 4;

/** Run up it first; the sled waits at the top. */
export const atTop = (stretch: ShapeDashSlope, x: number): boolean =>
  x > stretch.from + SLOPE.climb - 5;

export function comeToSlope(state: RunState, speed: number): void {
  state.pace = speed;
  state.rise = 0;
  state.gathered = 0;
  go(state, 'slide');
}

export function stepSlope({ state, dt, say }: Step, stretch: ShapeDashSlope): void {
  const held = state.holding;
  const inAir = state.lift > grassAt(stretch, state.x) + 3;
  state.rise -= (held ? PULL.held : inAir ? PULL.air : PULL.grass) * dt;
  state.x += state.pace * dt;
  state.lift += state.rise * dt;

  const grass = grassAt(stretch, state.x);
  if (state.lift > grass) {
    state.lean += (Math.atan2(state.rise, state.pace) - state.lean) * Math.min(1, dt * 6);
  } else {
    const steep = steepAt(stretch, state.x);
    const long = Math.hypot(1, steep);
    const speed = clamp(
      ((state.pace + state.rise * steep) / long) * (1 - DRAG * dt) -
        (held && steep > 0.05 ? BRAKE * dt : 0),
      SPEED.least,
      SPEED.most,
    );
    state.lift = grass;
    state.pace = speed / long;
    state.rise = (speed * steep) / long;
    state.lean = Math.atan(steep);
    if (held) {
      if (steep < 0) state.gathered = Math.min(1, state.gathered + dt * 3.2);
      else if (steep > 0.1) state.gathered = Math.max(0, state.gathered - dt * 6);
    } else if (state.gathered > 0.25 && steep > 0 && steep < 0.35) {
      state.rise = Math.max(0, state.rise) + 170 + 150 * state.gathered;
      state.lift += 4;
      state.gathered = 0;
      say('jump');
    }
  }
  if (state.x < stretch.to) return;
  const { lift } = state;
  goRun(state);
  state.lift = Math.max(0, lift);
  // It gets off the sled; the air there is not for a jump.
  state.jumps = lift > 0 ? 2 : 0;
}

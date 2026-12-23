/** Swinging over a pool: let go on the way forward, and the next rope is caught in the air. */
import type { ShapeDashRopes } from '../../types/game';
import { fall, go, goRun, type RunState, type Step } from './state';
import { clamp } from '../../utils/clamp';
import { smooth } from '../../utils/smooth';

/** Where a rope hangs from and how long it is; `art/run.py` draws it so. */
export const ROPE = { up: 275, long: 150 };
/** From the squirrel's feet to its paws over its head, in the pose `hang` of `art/scenery.py`. */
export const HANDS = 62;
/** Radians: how wide a held rope swings, one just left, and one nobody holds; and how fast. */
const WIDE = { held: 0.92, left: 0.3, idle: 0.22 };
const FAST = 2.65;
const GRAB_S = 0.36;
const SLIP_S = 0.18;
const GRAVITY = 720;
/** Swinging back, or nearly still at the end, the squirrel holds on. */
const LEAST_SPEED = 60;
const LEAP = { forward: 150, up: 130 };
/** How near a rope the paws catch it, and how far down it. */
const REACH = { across: 24, top: 25, over: 22 };

/** How far a rope is from hanging straight, in radians; forward is over 0. */
export function ropeAngle(state: RunState, stretch: ShapeDashRopes, i: number): number {
  const { wide, turn } = state.swings.get(i) ?? {
    wide: WIDE.idle,
    turn: stretch.ropes[i]?.turn ?? 0,
  };
  return -wide * Math.cos(FAST * (state.time + turn));
}

/** How fast the end of the held rope goes, forward over 0. */
export function ropeSpeed(state: RunState): number {
  const swing = state.swings.get(state.on);
  if (!swing) return 0;
  return ROPE.long * swing.wide * FAST * Math.sin(FAST * (state.time + swing.turn));
}

const handsAt = (ropeX: number, angle: number) => ({
  x: ropeX + ROPE.long * Math.sin(angle),
  lift: ROPE.up - ROPE.long * Math.cos(angle) - HANDS,
});

export function comeToRopes({ state, say }: Step): void {
  state.start = { x: state.x, lift: Math.max(0, state.lift) };
  state.on = -1;
  go(state, 'grab');
  say('jump');
}

/** Holds rope `i`, which swings on from where it is. */
const hold = (state: RunState, ropeX: number, i: number, angle: number): void => {
  const end = handsAt(ropeX, angle);
  state.slip = { x: state.x - end.x, lift: state.lift - end.lift };
  state.swings.set(i, {
    wide: WIDE.held,
    turn: Math.acos(clamp(-angle / WIDE.held, -1, 1)) / FAST - state.time,
  });
  state.on = i;
  go(state, 'swing');
};

export function stepRopes(step: Step, stretch: ShapeDashRopes): void {
  const { state, dt, pressed, say } = step;
  const rope = stretch.ropes[Math.max(0, state.on)];
  if (!rope) return goRun(state);

  if (state.mode === 'grab') {
    const part = smooth(state.since / GRAB_S);
    const end = handsAt(rope.x, -WIDE.held);
    state.x = state.start.x + (end.x - state.start.x) * part;
    state.lift = state.start.lift + (end.lift - state.start.lift) * part + 160 * part * (1 - part);
    if (part === 1) {
      hold(state, rope.x, 0, -WIDE.held);
      say('catch');
    }
    return;
  }

  if (state.mode === 'swing') {
    // Back from a fall the rope starts from behind again.
    if (!state.swings.has(state.on)) hold(state, rope.x, state.on, -WIDE.held);
    const angle = ropeAngle(state, stretch, state.on);
    const hands = handsAt(rope.x, angle);
    const slip = 1 - smooth(state.since / SLIP_S);
    state.x = hands.x + state.slip.x * slip;
    state.lift = hands.lift + state.slip.lift * slip;
    state.lean = angle;
    const speed = ropeSpeed(state);
    if (!pressed || speed < LEAST_SPEED) return;
    state.pace = Math.max(LEAP.forward, speed * Math.cos(angle));
    state.rise = Math.max(LEAST_SPEED, speed * Math.sin(angle)) + LEAP.up;
    const swing = state.swings.get(state.on);
    if (swing) swing.wide = WIDE.left;
    state.lean = 0;
    go(state, 'fly');
    say('jump');
    return;
  }

  state.x += state.pace * dt;
  state.rise -= GRAVITY * dt;
  state.lift += state.rise * dt;
  const next = stretch.ropes[state.on + 1];
  if (next) {
    const down = ROPE.up - state.lift - HANDS;
    const across = state.x - next.x - Math.sin(ropeAngle(state, stretch, state.on + 1)) * down;
    if (Math.abs(across) < REACH.across && down > REACH.top && down < ROPE.long + REACH.over) {
      hold(state, next.x, state.on + 1, clamp(Math.atan2(state.x - next.x, ROPE.long), -0.8, 0.5));
      say('catch');
      return;
    }
  }
  if (state.x >= stretch.to - 14 && state.lift <= 0 && state.lift > -40) {
    state.x = Math.max(state.x, stretch.to);
    state.lift = 0;
    goRun(state);
    say('land');
  } else if (state.lift < -30) {
    state.swings.delete(state.on);
    fall(step, 'splash', { ...handsAt(rope.x, -WIDE.held), mode: 'swing' });
  }
}

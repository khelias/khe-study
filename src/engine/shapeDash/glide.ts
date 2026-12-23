/** Under a leaf over a pool: held it rises, let go it sinks, and bees knock nuts loose. */
import type { ShapeDashGlide } from '../../types/game';
import { go, goRun, nutsInHand, type RunState, type Step } from './state';
import { clamp } from '../../utils/clamp';

const SPEED = 185;
const SLOWED = 110;
const PULL = { held: 620, free: -480 };
const RISE = { least: -200, most: 210 };
const AIR = { low: 14, high: 285 };
const STING = { across: 30, up: 38, nuts: 3, safeS: 1.5, slowS: 0.6 };
const BEE = { sway: 34, fast: 1.7 };

/** How high a bee is now. */
export const beeAt = (state: RunState, bee: ShapeDashGlide['bees'][number]): number =>
  bee.y + BEE.sway * Math.sin(bee.turn + state.time * BEE.fast);

export function comeToGlide({ state, say }: Step): void {
  state.rise = 260;
  go(state, 'glide');
  say('jump');
}

export function stepGlide({ state, dt, say }: Step, stretch: ShapeDashGlide): void {
  const pull = state.holding ? PULL.held : PULL.free;
  state.rise = clamp(state.rise + pull * dt, RISE.least, RISE.most);
  state.x += (state.safe > STING.safeS - STING.slowS ? SLOWED : SPEED) * dt;
  state.lift = clamp(state.lift + state.rise * dt, AIR.low, AIR.high);
  if (state.lift === AIR.low) state.rise = Math.max(0, state.rise);
  if (state.lift === AIR.high) state.rise = Math.min(0, state.rise);

  const stung =
    state.safe === 0 &&
    stretch.bees.some(
      (bee) =>
        Math.abs(bee.x - state.x) < STING.across &&
        Math.abs(beeAt(state, bee) - state.lift - 32) < STING.up,
    );
  if (stung) {
    state.safe = STING.safeS;
    state.lost += Math.min(STING.nuts, nutsInHand(state));
    say('sting');
  }
  if (state.x < stretch.to) return;
  goRun(state);
  state.soft = true;
  state.jumps = 2;
}

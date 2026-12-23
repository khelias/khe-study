/** Hopping over a pool from leaf to leaf: some dive, and the others sink under one who stays. */
import type { ShapeDashLeaves } from '../../types/game';
import { fall, go, goRun, type RunState, type Step } from './state';
import { smooth } from '../../utils/smooth';

const HOP_S = 0.4;
const HOP_UP = 58;
/** Where on the far shore the last hop ends. */
const ASHORE = 24;
/** Standing on a leaf before it begins to sink, and how long that takes. */
const HOLDS_S = 1.6;
const SINKS_S = 1.3;
/** A leaf this far under does not take one who lands, nor hold one who stands. */
const TOO_DEEP = { land: 0.6, stand: 0.85 };

/** How far under water a leaf is, from 0 to 1. */
export function depthOf(state: RunState, stretch: ShapeDashLeaves, i: number): number {
  const leaf = stretch.leaves[i];
  if (!leaf) return 0;
  if (leaf.dives) {
    return smooth((Math.sin((state.time + leaf.turn) * stretch.pace) - 0.25) * 2.2);
  }
  return state.mode === 'stand' && state.on === i ? smooth((state.since - HOLDS_S) / SINKS_S) : 0;
}

export function comeToLeaves(state: RunState, stretch: ShapeDashLeaves): void {
  state.x = stretch.from;
  state.lift = 0;
  state.on = -1;
  go(state, 'stand');
}

const splash = (step: Step, stretch: ShapeDashLeaves, from: number): void => {
  let dry = from;
  while (stretch.leaves[dry]?.dives) dry--;
  step.state.on = dry;
  fall(step, 'splash', { x: stretch.leaves[dry]?.x ?? stretch.from, lift: 0, mode: 'stand' });
};

export function stepLeaves(step: Step, stretch: ShapeDashLeaves): void {
  const { state, pressed, say } = step;
  if (state.mode === 'stand') {
    const depth = depthOf(state, stretch, state.on);
    state.lift = state.on < 0 ? 0 : -4 - 26 * depth;
    if (depth > TOO_DEEP.stand) splash(step, stretch, state.on);
    else if (pressed) {
      state.start = { x: state.x, lift: 0 };
      go(state, 'hop');
      say('jump');
    }
    return;
  }
  const next = stretch.leaves[state.on + 1];
  const to = next?.x ?? stretch.to + ASHORE;
  const part = Math.min(1, state.since / HOP_S);
  state.x = state.start.x + (to - state.start.x) * part;
  state.lift = 4 * HOP_UP * part * (1 - part);
  if (part < 1) return;
  if (!next) {
    goRun(state);
    say('land');
  } else if (depthOf(state, stretch, state.on + 1) > TOO_DEEP.land) {
    splash(step, stretch, state.on);
  } else {
    state.on += 1;
    go(state, 'stand');
    say('land');
  }
}

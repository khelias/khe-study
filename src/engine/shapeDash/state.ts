/**
 * What every stretch of Kujundite jooks shares: where the squirrel is and what it is doing. Lengths
 * are the run's own units, heights are over the boards, and `x` is a thing's middle.
 */
import type { ShapeDashProblem } from '../../types/game';

/**
 * `gate` and `home` wait. `stand` is on a leaf or before the first one, `hop` between two, `grab` the
 * leap to the first rope and `fly` from one to the next. After a `trip` or a `splash` comes `back`.
 */
type RunMode =
  | 'run'
  | 'gate'
  | 'stand'
  | 'hop'
  | 'grab'
  | 'swing'
  | 'fly'
  | 'slide'
  | 'glide'
  | 'trip'
  | 'splash'
  | 'back'
  | 'home';

export type RunEvent =
  'jump' | 'bounce' | 'land' | 'catch' | 'trip' | 'splash' | 'sting' | 'gate' | 'nut' | 'home';

export interface RunState {
  x: number;
  /** The feet over the boards, and how fast they rise and go forward where a stretch sets that. */
  lift: number;
  rise: number;
  pace: number;
  mode: RunMode;
  /** Seconds in this mode, and since the start. */
  since: number;
  time: number;
  /** Jumps used since the boards. */
  jumps: number;
  /** Comes down slowly, as after the glide. */
  soft: boolean;
  /** A finger is held that was put down in this stretch. */
  holding: boolean;
  /** The stretch the squirrel is in, or the next one. */
  stretch: number;
  /** The gate ahead, and when the last one opened, on `time`. */
  gate: number;
  opened: number;
  /** When each nut was taken; a bee takes some of them out of the count. */
  nuts: Map<string, number>;
  lost: number;
  /** Where the way of this mode began. */
  start: { x: number; lift: number };
  /** Where a fall goes back to, and what the squirrel does there. */
  back: { x: number; lift: number; mode: RunMode };
  /** The leaf or rope it is on or left last; -1 is the shore before them. */
  on: number;
  /** Ropes that have been held: how wide they swing, and their own shift in time. */
  swings: Map<number, { wide: number; turn: number }>;
  /** How far from the end of the rope it caught it; its paws slide there. */
  slip: { x: number; lift: number };
  /** Boulders on their way, by when they started. */
  rolling: Map<number, number>;
  /** How the sled or the rope leans, in radians, and how much of a leap is gathered, from 0 to 1. */
  lean: number;
  gathered: number;
  /** Seconds before a bee can sting again. */
  safe: number;
}

export interface Touch {
  /** A finger or Space is down, and came down since the last step. */
  down: boolean;
  pressed: boolean;
}

/** What a stretch needs for one step. */
export interface Step {
  state: RunState;
  problem: ShapeDashProblem;
  dt: number;
  pressed: boolean;
  say: (event: RunEvent) => void;
}

export const clamp = (value: number, least: number, most: number): number =>
  Math.min(most, Math.max(least, value));

/** From 0 to 1, slow at both ends. */
export const smooth = (part: number): number => {
  const p = clamp(part, 0, 1);
  return p * p * (3 - 2 * p);
};

/** The nuts the squirrel has with it. */
export const nutsInHand = (state: RunState): number => state.nuts.size - state.lost;

export const startRun = (): RunState => ({
  x: 0,
  lift: 0,
  rise: 0,
  pace: 0,
  mode: 'run',
  since: 0,
  time: 0,
  jumps: 0,
  soft: false,
  holding: false,
  stretch: 0,
  gate: 0,
  opened: 0,
  nuts: new Map(),
  lost: 0,
  start: { x: 0, lift: 0 },
  back: { x: 0, lift: 0, mode: 'run' },
  on: -1,
  swings: new Map(),
  slip: { x: 0, lift: 0 },
  rolling: new Map(),
  lean: 0,
  gathered: 0,
  safe: 0,
});

export const go = (state: RunState, mode: RunMode): void => {
  state.mode = mode;
  state.since = 0;
};

/** Back on the boards, on its feet. */
export const goRun = (state: RunState): void => {
  state.rise = 0;
  state.jumps = 0;
  state.lean = 0;
  go(state, 'run');
};

/** Falls, and then goes back to where the stretch says; the nuts stay. */
export const fall = (
  { state, say }: Step,
  how: 'trip' | 'splash',
  back: RunState['back'],
): void => {
  state.back = back;
  go(state, how);
  say(how);
};

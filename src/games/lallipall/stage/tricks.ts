/** What each animal does with him when he lands on it, moment by moment, until it sends him on. */
import type { Beast, Dweller, Track } from '../tracks';
import { clamp } from '../../../utils/clamp';
import { GRAVITY, RADIUS, SHORE, WATER, type Point } from './measures';

/** The moments of a trick that are heard, and that the animal moves by. */
export type TrickMoment =
  | 'gulp'
  | 'shout'
  | 'spit'
  | 'prick'
  | 'burst'
  | 'honk'
  | 'toss'
  | 'belly'
  | 'push'
  | 'turn'
  | 'kick'
  | 'juggle';

export interface TrickStep {
  at: Point;
  size: number;
  moments: TrickMoment[];
  /** The speed it sends him off with. */
  leaves: Point | null;
}

export interface Trick {
  beast: Beast;
  index: number;
  /** Seconds since it caught him. */
  readonly time: number;
  tick: (dt: number) => TrickStep;
}

interface Around {
  between: (from: number, to: number) => number;
  /** A crate to throw him at. */
  target: (from: Point) => Point;
  track: Track;
}

interface Go extends Around {
  /** Where he was caught, and where the animal's feet are. */
  from: Point;
  feet: Point;
  /** Says a moment, only the first time. */
  once: (moment: TrickMoment, id?: string) => void;
  /** Something found out at the first tick and kept. */
  keep: (find: () => Point) => Point;
  lob: ReturnType<typeof lobIn>;
}
type Act = (time: number, go: Go) => Omit<TrickStep, 'moments'>;

const mix = (a: Point, b: Point, k: number): Point => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  z: a.z + (b.z - a.z) * k,
});
const far = (a: Point, b: Point): number => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
/** How much longer he takes than the least time a height needs. */
const SLOWER_UP = 1.45;
/** How long a throw of this speed takes; up to a high stand longer, so that he comes down on it. */
const secondsTo = (a: Point, b: Point, speed: number): number =>
  Math.max(
    clamp(far(a, b) / speed, 0.22, 1.2),
    SLOWER_UP * Math.sqrt((2 * Math.max(0, b.y - a.y)) / GRAVITY),
  );
/** The speed that brings him from a point to another in `seconds`, over the wind. */
export const lobIn =
  (wind: number) =>
  (a: Point, b: Point, seconds: number): Point => ({
    x: (b.x - a.x) / seconds,
    y: (b.y - a.y) / seconds + (GRAVITY * seconds) / 2,
    z: (b.z - a.z) / seconds - (wind * seconds) / 2,
  });
export const above = ({ x, y, z }: Point, up: number, ahead = 0): Point => ({
  x: x + ahead,
  y: y + up,
  z,
});
const stays = (at: Point, size = 1) => ({ at, size, leaves: null });

const ACTS: Readonly<Record<Beast, Act>> = {
  // Into the mouth, a call from the belly, and out again.
  frog: (time, { from, feet, once, target, lob }) => {
    const mouth = above(feet, 1.1);
    if (time < 0.2) return stays(mix(from, mouth, time / 0.2), 1 - time * 3.5);
    once('gulp');
    if (time > 0.55) once('shout');
    if (time <= 1.5) return stays(mouth, 0.3);
    once('spit');
    const at = above(mouth, 0.9);
    const to = target(at);
    return { at, size: 1, leaves: lob(at, to, secondsTo(at, to, 15)) };
  },
  // The needles let the air out: he whirls about, smaller and smaller, and shoots off at the crates.
  hedgehog: (time, { from, once, keep, target }) => {
    const to = keep(() => target(from));
    once('prick');
    const k = Math.min(1, time / 2.1);
    const angle = time * 10.5;
    const wide = 2.3 * Math.sin(k * Math.PI) * (1 - k * 0.35);
    const at = {
      x: from.x + (to.x - from.x - 1.2) * k * k,
      y: Math.max(
        WATER + RADIUS * 0.6,
        from.y +
          0.4 +
          Math.sin(k * Math.PI) * 2.6 +
          Math.sin(angle) * wide * 0.55 +
          (to.y + 1.6 - from.y) * k * k,
      ),
      z: clamp(from.z + (to.z - from.z) * k + Math.cos(angle) * wide, -6, 6),
    };
    if (k < 1) return stays(at, 1 - 0.45 * k);
    once('burst');
    const fast = 13 / (far(at, to) || 1);
    return {
      at,
      size: 1,
      leaves: { x: (to.x - at.x) * fast, y: (to.y - at.y) * fast, z: (to.z - at.z) * fast },
    };
  },
  // Up on the antlers, and high over everything.
  moose: (time, { from, feet, once, target, lob }) => {
    const antlers = above(feet, 2.9, -0.2);
    if (time < 0.22) return stays(mix(from, antlers, time / 0.22));
    once('honk');
    const at = above(antlers, -0.5 * Math.sin(Math.min(1, (time - 0.22) / 0.4) * Math.PI));
    if (time <= 0.62) return stays(at);
    once('toss');
    return { at, size: 1, leaves: lob(at, target(at), 1.45) };
  },
  // Into the soft belly and out of it.
  bear: (time, { from, feet, once, keep, target, lob }) => {
    const to = keep(() => target(from));
    once('belly');
    const deep = mix(above(feet, 1.3), from, 0.55);
    const at = mix(from, deep, Math.sin(Math.min(1, time / 0.42) * Math.PI));
    if (time <= 0.42) return stays(at);
    once('push');
    return { at, size: 1, leaves: lob(at, to, secondsTo(at, to, 13)) };
  },
  // It turns its back and kicks with both feet.
  hare: (time, { from, feet, once, keep, target, lob }) => {
    const to = keep(() => target(from));
    once('turn');
    const at = mix(from, above(feet, 0.95, 0.9), Math.min(1, time / 0.25));
    if (time <= 0.4) return stays(at);
    once('kick');
    // Over the crate's middle, or his flat flight meets the edge of a high stand.
    return { at, size: 1, leaves: lob(at, above(to, 0.4), secondsTo(at, to, 17)) };
  },
  // Three times up from the tip of the bill, each time higher.
  crane: (time, { from, feet, once, target, lob }) => {
    const tip = above(feet, 3.35);
    const turn = Math.floor(time / 0.42);
    const k = (time / 0.42) % 1;
    const up = Math.sin(k * Math.PI);
    if (turn === 0) return stays(above(mix(from, tip, k), up));
    once('juggle', `juggle ${turn}`);
    if (turn < 3) return stays(above(tip, up * (0.7 + turn * 0.45)));
    once('toss');
    const to = target(tip);
    return { at: tip, size: 1, leaves: lob(tip, to, secondsTo(tip, to, 13)) };
  },
};

export function beginTrick(
  { beast, x, z }: Dweller,
  index: number,
  from: Point,
  around: Around,
): Trick {
  let time = 0;
  let kept: Point | null = null;
  const said = new Set<string>();
  const feet = { x, y: SHORE, z };
  const { wind } = around.track;
  return {
    beast,
    index,
    get time() {
      return time;
    },
    tick: (dt) => {
      time += dt;
      const moments: TrickMoment[] = [];
      const step = ACTS[beast](time, {
        ...around,
        from,
        feet,
        once: (moment, id = moment) => {
          if (said.has(id)) return;
          said.add(id);
          moments.push(moment);
        },
        keep: (find) => (kept ??= find()),
        lob: lobIn(wind),
      });
      return { ...step, moments };
    },
  };
}

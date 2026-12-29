/**
 * What each animal does with him, one skill each: a child learns what it does and throws him at it for
 * that. He leaves an animal the way he came to it, and none of them takes aim for the child.
 */
import type { Beast, Dweller, Track } from '../tracks';
import { clamp } from '../../../utils/clamp';
import { GRAVITY, SHORE, turnBetween, type Point } from './measures';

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

/** Where he leaves from, and how fast. */
export interface Leave {
  at: Point;
  speed: Point;
  /** In so many leaps from heap to heap, each aimed as it begins. */
  hops?: number;
}
export interface TrickStep {
  at: Point;
  size: number;
  moments: TrickMoment[];
  /** Set as it sends him off. */
  leaves: Leave | null;
}

export interface Trick {
  beast: Beast;
  index: number;
  /** Seconds since it caught him. */
  readonly time: number;
  /** What the child is to do now: pull him back from the frog's mouth, or tap for the crane. */
  readonly waits: 'pull' | 'tap' | null;
  /** The crane has him right before a crate, so a tap now surely hits it. */
  readonly holds: boolean;
  /** How he would leave if it were now; from the frog as he is aimed. */
  leaving: (speed?: Point) => Leave;
  /** The child has tapped, or pulled him back and let go. */
  send: (speed?: Point) => void;
  tick: (dt: number) => TrickStep;
}

interface Around {
  track: Track;
  /** The crate that stands nearest to a way; `null` when none does. */
  nearest: (from: Point, way: number) => Near | null;
}
/** A crate as it is seen from a place: the way to it, how far it is and how high. */
export interface Near {
  way: number;
  far: number;
  y: number;
}

interface Go {
  /** Where he was caught, and where the animal's feet are. */
  from: Point;
  feet: Point;
  /** The way he came, as a turn from straight ahead. */
  way: number;
  /** The crate the crane holds its swing at. */
  crate: Near | null;
  wind: number;
  time: number;
  /** Says a moment, only the first time. */
  once: (moment: TrickMoment, id?: string) => void;
}
type Pose = Omit<TrickStep, 'moments' | 'leaves'>;

interface Skill {
  /** Seconds until it sends him off by itself. */
  lasts: number;
  /** Which way he goes on: as he came, turned a little to a near crate, unless it says otherwise. */
  heads?: 'back' | 'straight' | 'swings';
  waits?: { for: 'pull' | 'tap'; since: number };
  /** Where he is and how large, until he leaves. */
  pose: (go: Go) => Pose;
  leaves: (go: Go) => Leave;
  /** The moments as he leaves. */
  ends: readonly TrickMoment[];
}

const mix = (a: Point, b: Point, k: number): Point => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
  z: a.z + (b.z - a.z) * k,
});
const above = ({ x, y, z }: Point, up: number, ahead = 0): Point => ({
  x: x + ahead,
  y: y + up,
  z,
});
/** A point so far on the way. */
export const along = ({ x, z }: Point, way: number, far: number, y: number): Point => ({
  x: x + Math.cos(way) * far,
  y,
  z: z + Math.sin(way) * far,
});
/** A speed on the way, so fast over the ground and so fast up. */
const heading = (way: number, flat: number, up: number): Point =>
  along({ x: 0, y: 0, z: 0 }, way, flat, up);
/** The speed that brings him from a point to another in `seconds`, whatever the wind. */
export const lob = (a: Point, b: Point, seconds: number, wind: number): Point => ({
  x: (b.x - a.x) / seconds,
  y: (b.y - a.y) / seconds + (GRAVITY * seconds) / 2,
  z: (b.z - a.z) / seconds - (wind * seconds) / 2,
});
const still = (at: Point, size = 1): Pose => ({ at, size });

/** Seconds until he looks out of the frog's mouth and can be pulled back. */
const FROG_HOLDS = 0.75;
/** Over the frog's open mouth, where he is pulled back from again. */
const mouthOf = (feet: Point): Point => above(feet, 2.35);
/** Before the bear's belly, on the way he goes back. */
const outOf = (feet: Point, way: number): Point => along(feet, way, 1.7, feet.y + 2.1);
/** How far to each side the crane swings him, how long a swing there and back takes, and how near a crate holds it. */
const SWING = { wide: 0.62, seconds: 4.4, holds: 0.17 };
/** Seconds a tap may come after the swing has left a crate. */
const LATE = 0.3;
/** Seconds the crane takes to have him on its bill, and between two touches of it. */
const HOP = 0.42;
const swung = (time: number) =>
  SWING.wide * Math.sin((Math.max(0, time - HOP) * Math.PI * 2) / SWING.seconds);
/** How high he whirls: into the lower crates of a heap. */
const LOW = 0.95;
/** The hedgehog's whirl: how far ahead its middle is, how wide it is, and how long it goes on. */
const WHIRL = { ahead: 5.2, wide: 2.7, narrow: 0.5, seconds: 3, rounds: 2.5 };

const SKILLS: Readonly<Record<Beast, Skill>> = {
  // Into the mouth, a call from the belly, and out again as the child aims him.
  frog: {
    lasts: Infinity,
    waits: { for: 'pull', since: FROG_HOLDS },
    pose: ({ time, from, feet, once }) => {
      const mouth = above(feet, 1.1);
      if (time < 0.2) return still(mix(from, mouth, time / 0.2), 1 - time * 3.5);
      once('gulp');
      if (time > 0.5) once('shout');
      return still(mouth, 0.3);
    },
    leaves: ({ feet, way }) => ({
      at: mouthOf(feet),
      speed: heading(way, 8, 7),
    }),
    ends: ['spit'],
  },
  // It turns its back and kicks him up with both feet, and he goes on in leaps like its own.
  hare: {
    lasts: 0.4,
    pose: ({ time, from, feet, way, once }) => {
      once('turn');
      return still(mix(from, along(feet, way, 0.9, feet.y + 1.1), Math.min(1, time / 0.25)));
    },
    leaves: ({ feet, way }) => ({
      at: along(feet, way, 0.9, feet.y + 1.1),
      speed: heading(way, 6, 8),
      hops: 4,
    }),
    ends: ['kick'],
  },
  // Up on the antlers, and high over what stands before it.
  moose: {
    lasts: 0.62,
    pose: ({ time, from, feet, once }) => {
      const antlers = above(feet, 2.9, -0.2);
      if (time < 0.22) return still(mix(from, antlers, time / 0.22));
      once('honk');
      return still(above(antlers, -0.5 * Math.sin(Math.min(1, (time - 0.22) / 0.4) * Math.PI)));
    },
    leaves: ({ feet, way, wind }) => {
      const at = above(feet, 2.9, -0.2);
      return { at, speed: lob(at, along(at, way, 7, 1.4), 1.5, wind) };
    },
    ends: ['toss'],
  },
  // Into the soft belly, and back out of it the way he came.
  bear: {
    lasts: 0.42,
    heads: 'back',
    pose: ({ time, from, feet, way, once }) => {
      once('belly');
      const deep = mix(above(feet, 1.3), from, 0.55);
      const k = Math.min(1, time / 0.42) * 2;
      if (k < 1) return still(mix(from, deep, Math.sin((k * Math.PI) / 2)));
      return still(mix(deep, outOf(feet, way), (k - 1) ** 2));
    },
    leaves: ({ feet, way }) => ({
      at: outOf(feet, way),
      speed: heading(way, 15, 0.5),
    }),
    ends: ['push'],
  },
  // Up and down on the tip of the bill, while the way he will go swings from side to side.
  crane: {
    lasts: HOP + SWING.seconds * 3,
    heads: 'swings',
    waits: { for: 'tap', since: HOP },
    pose: ({ time, from, feet, once }) => {
      const tip = above(feet, 3.35);
      const hop = Math.floor(time / HOP);
      const k = (time / HOP) % 1;
      const up = Math.sin(k * Math.PI);
      if (hop === 0) return still(above(mix(from, tip, k), up));
      once('juggle', `juggle ${hop}`);
      return still(above(tip, up * 0.8));
    },
    leaves: ({ feet, way, crate, wind }) => {
      const tip = above(feet, 3.35);
      const to = crate ? along(tip, way, crate.far, crate.y) : along(tip, way, 5.9, 0.9);
      return { at: tip, speed: lob(tip, to, 0.95, wind) };
    },
    ends: ['toss'],
  },
  // The needles let the air out, and he whirls round and round, smaller and smaller, on both sides of the way.
  hedgehog: {
    lasts: WHIRL.seconds,
    heads: 'straight',
    pose: ({ time, from, way, once }) => {
      once('prick');
      const k = Math.min(1, time / WHIRL.seconds);
      const into = Math.min(1, k * 4);
      const round = Math.PI + k * WHIRL.rounds * Math.PI * 2;
      const middle = along(from, way, WHIRL.ahead, 0);
      const wide = (WHIRL.wide + (WHIRL.narrow - WHIRL.wide) * k ** 5) * into;
      const y = from.y + (LOW - from.y) * into + Math.sin(k * Math.PI * 5) * 0.35;
      const on = along(middle, way, Math.cos(round) * (wide + (1 - into) * WHIRL.ahead), y);
      return still(along(on, way + Math.PI / 2, Math.sin(round) * wide, y), 1 - 0.45 * k);
    },
    leaves: ({ from, way }) => ({
      at: along(from, way, WHIRL.ahead + WHIRL.narrow, LOW),
      speed: heading(way, 5, 7),
    }),
    ends: ['burst'],
  },
};
/** A friend on the track: he bounces off that head, high and on the way he came. */
const FRIEND: Skill = {
  lasts: 0.45,
  pose: ({ time, from, feet, once }) => {
    const head = above(feet, 2.35);
    if (time < 0.18) return still(mix(from, head, time / 0.18));
    once('turn');
    return still(above(head, -0.35 * Math.sin(Math.min(1, (time - 0.18) / 0.27) * Math.PI)));
  },
  leaves: ({ feet, way }) => ({ at: above(feet, 2.35), speed: heading(way, 9, 6.5) }),
  ends: ['toss'],
};
/** What the sum of the ticks may be off by. */
const DT_LEAST = 1e-6;

export function beginTrick(
  { beast, x, z, gives }: Dweller,
  index: number,
  from: Point,
  came: number,
  { nearest, track: { wind } }: Around,
): Trick {
  const { lasts, heads, waits, pose, leaves, ends } = gives ? FRIEND : SKILLS[beast];
  const feet = { x, y: SHORE, z };
  const said = new Set<string>();
  let time = 0;
  let sent: Leave | null = null;
  let moments: TrickMoment[] = [];
  const once = (moment: TrickMoment, id: string = moment) => {
    if (said.has(id)) return;
    said.add(id);
    moments.push(moment);
  };
  const go = (way: number, crate: Near | null = null): Go => ({
    from,
    feet,
    way,
    crate,
    wind,
    time,
    once,
  });
  /** Where the swing has him, held fast at a crate it passes. */
  const swing = (): { way: number; crate: Near | null } => {
    const way = swung(time);
    const crate = nearest(feet, way);
    return crate && Math.abs(crate.way - way) < SWING.holds
      ? { way: crate.way, crate }
      : { way, crate: null };
  };
  let lastHeld: { crate: Near; time: number } | null = null;
  const goNow = (): Go => {
    if (heads === 'swings') {
      const { way, crate } = swing();
      return go(way, crate);
    }
    const way = heads === 'back' ? came + Math.PI : came;
    return go(heads === 'straight' ? way : turned(way, nearest(feet, way)));
  };
  const waitsNow = () => (waits && time >= waits.since && !sent ? waits.for : null);
  const leaving = (speed?: Point): Leave => {
    const plain = leaves(goNow());
    return speed ? { at: plain.at, speed } : plain;
  };
  return {
    beast,
    index,
    get time() {
      return time;
    },
    get waits() {
      return waitsNow();
    },
    get holds() {
      return heads === 'swings' && swing().crate !== null;
    },
    leaving,
    send: (speed) => {
      // A tap that comes a moment late still counts for the crate that was held.
      const late = lastHeld && time - lastHeld.time < LATE ? lastHeld.crate : null;
      sent ??= late ? leaves(go(late.way, late)) : leaving(speed);
    },
    tick: (dt) => {
      time += dt;
      moments = [];
      if (heads === 'swings') {
        const { crate } = swing();
        if (crate) lastHeld = { crate, time };
      }
      if (time + DT_LEAST >= lasts) sent ??= leaving();
      if (!sent) return { ...pose(goNow()), moments, leaves: null };
      moments.push(...ends);
      return { at: sent.at, size: 1, moments, leaves: sent };
    },
  };
}

/** How far a way may be turned towards a crate, in radians, so that a near miss is none. */
export const STEERS = 0.13;
export const turned = (way: number, to: Near | null): number => {
  if (!to) return way;
  const off = turnBetween(way, to.way);
  return Math.abs(off) > STEERS * 1.5 ? way : way + clamp(off, -STEERS, STEERS);
};

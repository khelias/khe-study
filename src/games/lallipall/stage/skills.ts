/** What the friends do in the air, as plain sums: which speeds a touch gives, and how one floats. */
import { clamp } from '../../../utils/clamp';
import { CRATE, RADIUS, TICK, turnBetween, type Point } from './measures';
import { along, lob } from './tricks';

/** As many crates stay on him as he has burrs, and from how near to his skin. */
export const BURRS = 6;
export const STICKS = CRATE * 0.95;
/** Each crate that stays on him makes him so much larger and heavier, so many a second; so fast he rolls, and up over a stand. */
export const GROWS = { size: 0.18, mass: 0.5, speed: 2.5, rolls: 9, climbs: 4.5 };
/** Ticks after the last crate has stuck: from when he may be shaken, as long as he rolls by himself, and as long as he climbs. */
export const STUCK = { shaken: 60, rolls: 270, climbs: 8 };

/**
 * How far a large one turns to the middle of all that stands ahead, so that he takes both sides, with so much of
 * a turn left to him.
 */
export function rollsTo(from: Point, way: number, crates: readonly Point[], most: number): number {
  const offs = crates
    .filter((one) => farTo(from, one) < 9)
    .map((one) => turnBetween(way, wayTo(from, one)))
    .filter((off) => Math.abs(off) < 0.7);
  if (offs.length === 0) return 0;
  return clamp(offs.reduce((sum, off) => sum + off, 0) / offs.length, -most, most);
}

/** A leap from the hare: so long in seconds, onto a heap so near or else so far on. */
const HOPS = { seconds: 1.15, least: 2, most: 8, on: 6 };
/** The speed of a leap onto the top of the nearest heap that lies on his way, turned at most so far, or straight on. */
export function hopTo(
  from: Point,
  way: number,
  crates: readonly Point[],
  wind: number,
  radius: number,
  most: number,
): Point {
  const off = (one: Point) => Math.abs(turnBetween(way, wayTo(from, one)));
  const far = (one: Point) => farTo(from, one);
  const near = least(
    crates,
    far,
    (one) => off(one) < most && far(one) > HOPS.least && far(one) < HOPS.most,
  );
  const top =
    near &&
    least(
      crates,
      (one) => -one.y,
      (one) => farTo(one, near) < 0.9,
    );
  const to = top ? { ...top, y: top.y + CRATE / 2 + radius } : along(from, way, HOPS.on, RADIUS);
  return lob(from, to, HOPS.seconds, wind);
}

export const CHARGE = { speed: 21, seconds: 0.75 };

/** How large each of the three is, and how far to a side the outer ones go. */
export const SPLIT = { radius: 0.52, wide: 0.38 };

const wayTo = (from: Point, to: Point) => Math.atan2(to.z - from.z, to.x - from.x);
const farTo = (from: Point, to: Point) => Math.hypot(to.z - from.z, to.x - from.x);

/** The one that comes first by this, of those that will do. */
const least = (
  crates: Iterable<Point>,
  by: (one: Point) => number,
  fits: (one: Point) => boolean,
) => [...crates].filter(fits).sort((a, b) => by(a) - by(b))[0];

/** The middle of the crates that stand by this one. */
function heapOf(one: Point, crates: readonly Point[]): Point {
  const by = crates.filter((other) => farTo(one, other) < 1.6);
  const mean = (axis: keyof Point) => by.reduce((sum, other) => sum + other[axis], 0) / by.length;
  return { x: mean('x'), y: mean('y'), z: mean('z') };
}

/** The speeds of the three, the middle one first; each goes for the crates that stand on its way. */
export function splitSpeeds(
  from: Point,
  { x, y, z }: Point,
  way: number,
  crates: readonly Point[],
  wind: number,
): Point[] {
  const flat = Math.max(6, Math.hypot(x, z));
  return [0, -SPLIT.wide, SPLIT.wide].map((side) => {
    const to = way + side;
    const off = (one: Point) => Math.abs(turnBetween(to, wayTo(from, one)));
    const near = least(
      crates,
      off,
      (one) => off(one) < SPLIT.wide * 0.75 && farTo(from, one) > 1.5,
    );
    if (!near) return { x: Math.cos(to) * flat, y: y + 1.5, z: Math.sin(to) * flat };
    const heap = heapOf(near, crates);
    return lob(from, heap, clamp(farTo(from, heap) / Math.max(12, flat), 0.25, 1), wind);
  });
}

/** How fast he goes where he is shown, and the least seconds it takes. */
export interface Dart {
  speed: number;
  least: number;
}
export const DART: Dart = { speed: 19, least: 0.12 };
/** With a friend's skill, in an arc: he comes down on what he was shown, not against its stand. */
export const GAINED_DART: Dart = { speed: 11, least: 0.85 };
export const dart = (from: Point, to: Point, wind: number, { speed, least }: Dart): Point => {
  const far = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
  return lob(from, to, Math.max(least, far / speed), wind);
};

/** The crates shaken off fly each at another of those that stand ahead, or else fan out before him. */
export function shaken(
  froms: readonly Point[],
  way: number,
  crates: readonly Point[],
  wind: number,
): Point[] {
  const free = new Set(crates);
  return froms.map((from, i) => {
    const off = (one: Point) => Math.abs(turnBetween(way, wayTo(from, one)));
    const far = (one: Point) => farTo(from, one);
    const to = least(free, far, (one) => far(one) > 1.2 && far(one) < 13 && off(one) < 0.9);
    if (to) {
      // One is enough for all that stand by it.
      for (const one of free) if (farTo(one, to) < 1.2) free.delete(one);
      return lob(from, to, clamp(farTo(from, to) / 14, 0.25, 0.9), wind);
    }
    const on = way + (i - (froms.length - 1) / 2) * 0.35;
    return { x: Math.cos(on) * 11, y: 4, z: Math.sin(on) * 11 };
  });
}

/** How fast she floats, how fast she turns, how far from straight ahead, and how quickly she sinks. */
const FLOAT = { speed: 6.8, turns: 2.1, most: 1.15, sinks: -0.7 };
/** Her speed in the next tick: the child steers to the sides, and she finds the height of a crate ahead. */
export function floats(
  at: Point,
  { x, y, z }: Point,
  way: number,
  side: number,
  crates: readonly Point[],
): Point {
  const flat = Math.hypot(x, z);
  const steered = clamp(way + side * FLOAT.turns * TICK, -FLOAT.most, FLOAT.most);
  const far = (one: Point) => farTo(at, one);
  const off = (course: number, one: Point) => Math.abs(turnBetween(course, wayTo(at, one)));
  const close = least(
    crates,
    far,
    (one) => far(one) > 0.7 && far(one) < 4.5 && off(steered, one) < 0.7,
  );
  // One she nearly has draws her the rest of the way.
  const to = close
    ? steered + clamp(turnBetween(steered, wayTo(at, close)), -1, 1) * TICK * 6
    : steered;
  // Hair carries her a little up, not onto a tower.
  const next = least(
    crates,
    far,
    (one) => one.y - at.y <= 1.8 && far(one) > 0.6 && far(one) < 9 && off(to, one) < 0.75,
  );
  const wants = next
    ? clamp(((next.y + 0.36 - at.y) * FLOAT.speed) / Math.max(1.5, far(next)), -5, 3)
    : FLOAT.sinks;
  const k = Math.min(1, TICK * 6);
  const fast = flat + (FLOAT.speed - flat) * k;
  return { x: Math.cos(to) * fast, y: y + (wants - y) * k, z: Math.sin(to) * fast };
}

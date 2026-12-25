/**
 * The trails of the tracks deed. Each clearing has one to follow and others' that cross it. A place is a
 * share of the clearing's width and depth; how many tracks fit on a trail is for the screen to say.
 */
import { YEAR, type ForestAnimal } from '../../engine/ownForest';
import { shuffle, getRandom } from '../../engine/rng';
import type { RngFunction } from '../../types/game';
import { aboutIn } from './cast';
import { GAITS, type Gait } from './prints';
import { type Place } from './layout';
import { clamp } from '../../utils/clamp';

export type Side = 'left' | 'right' | 'near' | 'far';

export interface Trail {
  id: ForestAnimal;
  way: readonly Place[];
  /** A hare's goes on to a dead end, while the hare itself has leapt aside and on from there. */
  dead?: readonly Place[];
  leap?: readonly Place[];
}
export interface Clearing {
  main: Trail;
  others: readonly Trail[];
  /** From which side the trail comes in, and where it leaves; the last one ends where the animal hides. */
  from: Side;
  to: Side | null;
  /** The child starts somewhere on the way, and the toes tell which end is right. */
  startsAt: number;
  /** Every so many tracks one is half filled with snow or leaves. */
  covers: number;
}

export const CLEARINGS = 3;
const POINTS = 48;

/** A smooth line through the points. */
export function smooth(points: readonly Place[], count = POINTS): Place[] {
  const at = (i: number) => points[Math.max(0, Math.min(points.length - 1, i))]!;
  return Array.from({ length: count }, (_, n) => {
    const t = (n / (count - 1)) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(t));
    const f = t - i;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const one = (k: 0 | 1) =>
      0.5 *
      (2 * b[k] +
        (c[k] - a[k]) * f +
        (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f ** 2 +
        (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3);
    return [one(0), one(1)] as const;
  });
}

export const apart = (a: Place, b: Place): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

const OPPOSITE: Record<Side, Side> = { left: 'right', right: 'left', near: 'far', far: 'near' };
const onSide = (side: Side, share: number): Place => {
  if (side === 'left') return [0, 0.25 + share * 0.6];
  if (side === 'right') return [1, 0.25 + share * 0.6];
  return [0.18 + share * 0.64, side === 'near' ? 1 : 0.05];
};

/** Asked for thousands of pairs a trail, so without a root. */
const isWithin = (a: Place, b: Place, far: number): boolean =>
  (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 < far * far;
/** Two lines cross when somewhere they come as near as two of their points lie apart. */
export const cross = (a: readonly Place[], b: readonly Place[]): boolean =>
  a.some((one) => b.some((other) => isWithin(one, other, 0.04)));
/** The share of `b` that runs along `a`, where the two could not be told apart. */
export const along = (a: readonly Place[], b: readonly Place[]): number =>
  b.filter((one) => a.some((other) => isWithin(one, other, 0.07))).length / b.length;

/** Those who cross it: of other kinds of feet at first, and later of the same. */
export function othersFor(
  id: ForestAnimal,
  level: number,
  step: number,
  rng: RngFunction,
): ForestAnimal[] {
  const { month, dark } = YEAR[step]!;
  const about = new Set([...aboutIn(month, dark), ...aboutIn(month, !dark)].map((one) => one.id));
  const foot = GAITS[id]?.foot;
  const all = shuffle(
    [...about].filter((one) => one !== id && GAITS[one] && GAITS[one].foot !== 'sign'),
    rng,
  );
  const alike = all.filter((one) => GAITS[one]!.foot === foot);
  const unlike = all.filter((one) => GAITS[one]!.foot !== foot);
  const many = level < 2 ? 1 : level < 4 ? 2 : 3;
  const same = level < 3 ? 0 : level < 5 ? 1 : 2;
  return [...alike.slice(0, same), ...unlike, ...alike.slice(same)].slice(0, many);
}

function layMain(from: Side, to: Side | null, start: Place | null, rng: RngFunction): Place[] {
  const a = start ?? onSide(from, rng());
  // The last one ends well away from where it comes in.
  const b: Place = to
    ? onSide(to, rng())
    : [0.24 + rng() * 0.52, from === 'far' ? 0.62 + rng() * 0.2 : 0.2 + rng() * 0.22];
  const bend = (share: number): Place => {
    const [x, y] = [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share];
    return [clamp(x + (rng() - 0.5) * 0.36, 0.1, 0.9), clamp(y + (rng() - 0.5) * 0.36, 0.16, 0.9)];
  };
  return smooth([a, bend(0.35), bend(0.7), b]);
}

/** Three clearings with the trail of `id` through them. */
export function layTrails(
  id: ForestAnimal,
  level: number,
  step: number,
  rng: RngFunction,
): Clearing[] {
  const clearings: Clearing[] = [];
  const isMute = GAITS[id]?.foot === 'sign' || GAITS[id]?.foot === 'slime';
  let from: Side = 'near';
  let start: Place | null = null;
  for (let k = 0; k < CLEARINGS; k += 1) {
    const last = k === CLEARINGS - 1;
    const sides = (['left', 'right', 'far'] as const).filter((side) => side !== from);
    const to: Side | null = last ? null : getRandom(sides, rng);
    const who = othersFor(id, level, step, rng);
    const doubles = GAITS[id]?.doubles === true && level > 1 && k === 1;
    let best: Clearing | null = null;
    let good = -1;
    // Lines are drawn until they cross and end well apart; else the best of them is taken.
    for (let tries = 0; tries < 60; tries += 1) {
      const way = layMain(from, to, start, rng);
      const end = way[way.length - 1]!;
      const others: Trail[] = [];
      for (const one of who) {
        const [a, b] = rng() < 0.6 ? (['left', 'right'] as const) : (['near', 'far'] as const);
        const turned = rng() < 0.5;
        const line = smooth([
          onSide(turned ? b : a, rng()),
          [0.25 + rng() * 0.5, 0.3 + rng() * 0.45],
          onSide(turned ? a : b, rng()),
        ]);
        others.push({ id: one, way: line });
      }
      const ends = [
        way[0]!,
        end,
        ...others.flatMap((one) => [one.way[0]!, one.way[one.way.length - 1]!]),
      ];
      const clear = ends.every((one, i) =>
        ends.every((other, j) => i >= j || apart(one, other) > 0.17),
      );
      const ended = (apart(way[0]!, end) > 0.42 ? 4 : 0) + (clear ? 1 : 0);
      // What cannot be better than the best so far is not looked at closely.
      if (ended + 4 + (doubles ? 2 : 0) <= good) continue;
      const score =
        ended +
        (others.some((one) => cross(way, one.way)) ? 2 : 0) +
        (others.every((one) => along(way, one.way) < 0.22) ? 2 : 0);
      const main: Trail = { id, way };
      if (doubles) {
        // It ran on, came back in its own tracks, and leapt off to the side from the middle.
        const at = Math.round(POINTS * 0.5);
        const [x, y] = way[at]!;
        const [dx, dy] = [way[at + 3]![0] - x, way[at + 3]![1] - y];
        const long = Math.hypot(dx, dy) || 1;
        const off = [
          [x - (dy / long) * 0.2, y + (dx / long) * 0.2],
          [x + (dy / long) * 0.2, y - (dx / long) * 0.2],
        ].find(([u, v]) => u! > 0.12 && u! < 0.88 && v! > 0.2 && v! < 0.88) as Place | undefined;
        if (off && apart(off, end) > 0.25) {
          const dead = way.slice(at, Math.round(POINTS * 0.76));
          const leap = smooth([
            off,
            [
              (off[0] + end[0]) / 2 + (off[0] - x) * 0.6,
              (off[1] + end[1]) / 2 + (off[1] - y) * 0.6,
            ],
            end,
          ]);
          if (along(leap, dead) < 0.35 && apart(dead[dead.length - 1]!, end) > 0.15)
            Object.assign(main, { way: way.slice(0, at + 1), dead, leap });
        }
      }
      const total = score + (doubles && main.leap ? 2 : 0);
      if (total > good) {
        good = total;
        best = {
          main,
          others,
          from,
          to,
          // What has no front does not tell which end is right.
          startsAt: level > 3 && k === 0 && !isMute ? 0.4 : 0,
          covers: level < 3 ? 0 : level < 5 ? 3 : 2,
        };
      }
      if (total >= (doubles ? 11 : 9)) break;
    }
    clearings.push(best!);
    if (to) {
      const out = best!.main.leap ?? best!.main.way;
      const end = out[out.length - 1]!;
      from = OPPOSITE[to];
      // It comes in at the height at which it left.
      start =
        from === 'near'
          ? [end[0], 1]
          : from === 'far'
            ? [end[0], 0.05]
            : [from === 'left' ? 0 : 1, end[1]];
    }
  }
  return clearings;
}

/** So many tracks lie on a trail, as far as its length allows. */
const LEAST = 6;

export interface Step {
  x: number;
  y: number;
  /** The way it points, in degrees from straight up. */
  turn: number;
  size: number;
}

/** The tracks on a line, in pixels: `size` is one track's, and those farther off are smaller. */
export function stepsOn(
  way: readonly Place[],
  id: ForestAnimal,
  ground: { left: number; top: number; width: number; height: number },
  size: number,
): Step[] {
  const gait: Gait = GAITS[id] ?? { foot: 'paw', step: 1.5, side: 0 };
  const points = way.map(
    ([x, y]) => [ground.left + x * ground.width, ground.top + y * ground.height] as const,
  );
  // On a short trail the feet fall closer, so that there is something to follow.
  const whole = points
    .slice(1)
    .reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i]![0], y - points[i]![1]), 0);
  const stride = Math.min(gait.step, Math.max(gait.step * 0.6, whole / (LEAST * size)));
  const steps: Step[] = [];
  let left = size * 0.5;
  for (let i = 1; i < points.length; i += 1) {
    const [a, b] = [points[i - 1]!, points[i]!];
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let done = 0;
    while (long - done >= left) {
      done += left;
      const share = done / long;
      const down = way[i]![1];
      const here = size * (0.72 + 0.42 * down);
      const n = steps.length;
      const sway = (gait.sways ?? 0) * Math.sin(n * 1.9) * here * 0.32;
      const off = (n % 2 ? 1 : -1) * gait.side * here + sway;
      const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      steps.push({
        x: a[0] + (b[0] - a[0]) * share - uy * off,
        y: a[1] + (b[1] - a[1]) * share + ux * off * 0.75,
        turn: (Math.atan2(uy, ux) * 180) / Math.PI + 90,
        size: here,
      });
      left = stride * here;
    }
    left -= long - done;
  }
  return steps;
}

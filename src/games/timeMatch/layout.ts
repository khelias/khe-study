/**
 * Where the wood and the clock lie on a screen, how light it is at a time, and how a finger turns the
 * hands. In the screen's pixels; a time is minutes, as in `src/engine/dayClock.ts`.
 */
import { SCENE } from '../../components/scenes/fit';
import type { Point } from '../../components/oak/layout';
import { isLow, promptExtra } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import { dayTime, DIAL } from '../../engine/dayClock';
import { clamp } from '../../utils/clamp';

/** The clock's rim, in units of a hundredth of its radius. */
export const RIM = 106;

/** On a wide screen and a tablet the scene is shown nearer, and loses a part of its sky. */
const CLOSER = 1.2;
/** What an upright screen leaves the scene under the bar at least, with the gaps round the clock. */
const LEAST_VIEW = 292;
/** Top prompt space on non-low wide screens so the clock sits clearly below the prompt card. */
const PROMPT_WIDE = 74;
export interface DayLayout {
  /** The home scene: its left top corner and its pixels to a unit. */
  scene: Point & { scale: number };
  /** The part of the screen the scene shows in; the clock lies under it or over its right side. */
  view: { width: number; height: number };
  dial: Point & { r: number };
  /** Between which points the sun and the moon cross the sky, and how wide the sun is. */
  sky: { left: number; right: number; low: number; high: number; sun: number };
}

/** On a low landscape screen the clock stands beside the prompt: how far from the right edge it ends. */
export function promptEnd(safe: Room): number | undefined {
  if (!isLow(safe)) return undefined;
  const r = Math.min(safe.height * 0.39, safe.width * 0.2);
  return Math.ceil((2 * r * RIM) / 100 + 36);
}

export function layDay(screen: { width: number; height: number }, safe: Room): DayLayout {
  const bottom = safe.top + safe.height;
  const right = safe.left + safe.width;
  const low = isLow(safe);
  const promptRoom = low ? 0 : PROMPT_WIDE + promptExtra(safe);
  const under = Math.min(
    safe.width * 0.4,
    screen.height * 0.215,
    (safe.height - LEAST_VIEW) / 2.12,
  );
  const beside = Math.min(
    low ? safe.height * 0.39 : (safe.height - promptRoom) * 0.44,
    safe.width * 0.2,
  );
  /** The clock lies under the wood where it is bigger there. */
  const tall = under > beside;
  const r = tall ? under : beside;
  const rim = (r * RIM) / 100;
  const dial = tall
    ? { x: safe.left + safe.width / 2, y: bottom - rim - 10, r }
    : {
        x: right - rim - 24,
        y: low
          ? safe.top + safe.height / 2 + 4
          : safe.top + promptRoom + (safe.height - promptRoom) / 2,
        r,
      };
  const view = tall
    ? { width: screen.width, height: dial.y - rim - 12 }
    : { width: screen.width, height: screen.height };
  /** The width beside the clock. */
  const free = tall ? right : dial.x - rim - 12;

  const height = tall
    ? clamp(screen.width * 1.15, view.height, view.height * CLOSER)
    : Math.max(view.height, (screen.width * SCENE.height) / SCENE.width) * CLOSER;
  const scale = height / SCENE.height;
  const width = SCENE.width * scale;
  const middle = (safe.left + free) / 2;
  const scene = {
    // The wood round the river is in the middle of what the clock leaves.
    x: clamp(middle - width * 0.522, screen.width - width, 0),
    y: (view.height - height) * (tall ? 1 : 0.55),
    scale,
  };
  const skyHigh = safe.top + (low ? 58 : tall && safe.width < 768 ? 132 : 108);
  return {
    scene,
    view,
    dial,
    sky: {
      left: safe.left + 84,
      right: free - 84,
      low: Math.max(skyHigh + 28, scene.y + height * 0.34),
      high: skyHigh,
      sun: Math.min(64, view.height * 0.15),
    },
  };
}

/** A place of the scene, in shares of its picture. */
export const placeIn = ({ scene }: DayLayout, [x, y]: readonly [number, number]): Point => ({
  x: scene.x + x * SCENE.width * scene.scale,
  y: scene.y + y * SCENE.height * scene.scale,
});

/** How dark it is at an hour, from 0 to 1. */
const DARK = [
  [0, 1],
  [4.5, 1],
  [6, 0.35],
  [7.5, 0],
  [17.5, 0],
  [19.5, 0.4],
  [21.5, 0.9],
  [22.5, 1],
  [24, 1],
] as const;

export interface Light {
  night: number;
  stars: number;
  /** The red of a rising and a setting sun. */
  dusk: number;
  lamps: number;
  /** How far on its way over the sky, or null when it is down. */
  sun: number | null;
  moon: number | null;
}

const onWay = (share: number): number | null => (share < 0 || share > 1 ? null : share);

export function lightAt(minutes: number): Light {
  const hour = dayTime(minutes) / 60;
  const next = Math.max(
    1,
    DARK.findIndex(([at]) => at >= hour),
  );
  const [from, to] = [DARK[next - 1]!, DARK[next]!];
  const night = from[1] + ((to[1] - from[1]) * (hour - from[0])) / (to[0] - from[0]);
  return {
    night,
    stars: clamp((night - 0.5) * 2, 0, 1),
    dusk: clamp(1 - Math.min(Math.abs(hour - 6.4) / 1.6, Math.abs(hour - 18.8) / 1.8), 0, 1),
    lamps: clamp(night * 1.2, 0, 1),
    sun: onWay((hour - 5.5) / 14),
    moon: onWay(((hour + 4.5) % 24) / 10.5),
  };
}

/** Where the sun or the moon stands on its way. */
export const skyAt = ({ sky }: DayLayout, share: number): Point => ({
  x: sky.left + (sky.right - sky.left) * share,
  y: sky.low + (sky.high - sky.low) * Math.sin(share * Math.PI),
});

export type Hand = 'hour' | 'minute';

export const handAngle = (minutes: number, hand: Hand): number =>
  hand === 'hour' ? (dayTime(minutes) % DIAL) / 2 : (dayTime(minutes) % 60) * 6;

/** Clockwise from twelve, in degrees. */
export const angleOf = ({ x, y }: Point): number => (Math.atan2(x, -y) * 180) / Math.PI;

/** The shorter way from one angle to another. */
const between = (from: number, to: number): number => ((to - from + 540) % 360) - 180;

/** Which hand a finger takes, given where it is from the clock's middle in radii. */
export function handUnder(finger: Point, minutes: number): Hand {
  const far = Math.hypot(finger.x, finger.y);
  const angle = angleOf(finger);
  const off = (hand: Hand) => Math.abs(between(handAngle(minutes, hand), angle));
  if (far < 0.35) return 'hour';
  return far < 0.68 && off('hour') < 40 && off('hour') <= off('minute') ? 'hour' : 'minute';
}

/** Minutes a hand turned from one angle to another moves the clock. */
export const turned = (hand: Hand, from: number, to: number): number =>
  between(from, to) * (hand === 'hour' ? 2 : 1 / 6);

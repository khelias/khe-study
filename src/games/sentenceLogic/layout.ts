/** The meadow on a screen, and the ways of the squirrel and the fox over it, in the screen's pixels. */
import { clearingFrom, type Point } from '../../components/oak/layout';
import type { Room } from '../../components/world/WorldFrame';
import { HEAP, heapAt, meadowOf, type Hiding, type Meadow } from '../../engine/hideAndSeek';

/** Units of the pictures in the meadow's. */
export const SIZE = { heap: HEAP / 92, animal: 0.78, squirrel: 1 };
/** Least side of what a finger has to hit. */
const FINGER = 44;

export interface MeadowLayout {
  meadow: Meadow;
  unit: number;
  left: number;
  clearing: { left: number; top: number; scale: number };
  /** Where the squirrel waits for a hiding place. */
  home: Point;
}

export function layMeadow(screen: { width: number; height: number }, safe: Room): MeadowLayout {
  const meadow = meadowOf(safe.width, screen.height);
  const { unit } = meadow;
  const tall = screen.height > safe.width;
  return {
    meadow,
    unit,
    left: safe.left,
    clearing: clearingFrom(screen, screen.height * (tall ? 0.4 : 0.36)),
    home: {
      x: safe.left + safe.width * (tall ? 0.83 : 0.47),
      y: safe.top + safe.height - 14 * unit,
    },
  };
}

/** A point of the meadow on the screen. */
export const onScreen = ({ left, unit }: MeadowLayout, { x, y }: Point): Point => ({
  x: left + x * unit,
  y: y * unit,
});

export interface Spot extends Point {
  /** Things and heaps nearer to the eye lie over those farther off. */
  z: number;
}

export function spotOf(layout: MeadowLayout, heap: Hiding): Spot {
  const { x, y, back } = heapAt(layout.meadow, heap);
  const thing = Math.round(layout.meadow.things[heap.thing].y);
  return { ...onScreen(layout, { x, y }), z: thing + (back ? -1 : 1) };
}

/** What a finger has to hit to look in a heap. */
export function buttonOf({ x, y }: Point, unit: number) {
  const width = Math.max(FINGER, HEAP * 1.05 * unit);
  const height = Math.max(FINGER, HEAP * 0.82 * unit);
  return { left: x - width / 2, top: y + 8 * unit - height, width, height };
}

export interface Step extends Point {
  scale: number;
}

interface FoxStep extends Step {
  /** It goes and looks to the right. */
  right: boolean;
}

/** The picture that looks the way the fox goes; a mirrored one would have its light on the wrong side. */
export const foxFacing = ({ right }: Pick<FoxStep, 'right'>, walks: boolean) =>
  `fox${walks ? '-walk' : ''}${right ? '-right' : ''}` as const;

export const leaperFacing = (home: Point, to: Point) =>
  to.x > home.x ? 'squirrel-happy-right' : 'squirrel-happy';

/** The squirrel's leap into a heap. */
export const leapAt = ({ home, unit }: MeadowLayout, to: Point, share: number): Step => ({
  x: home.x + (to.x - home.x) * share,
  y: home.y + (to.y - home.y) * share - Math.sin(share * Math.PI) * 90 * unit,
  scale: 1 - share * 0.4,
});

/** Where the fox stands to look in a heap: on the side it came from. */
function foxStands(layout: MeadowLayout, path: readonly Hiding[], i: number): FoxStep {
  const { unit } = layout;
  const heap = path[i];
  if (!heap) {
    // Out of sight to the left, on a level with the first heap.
    const first = path[0] ? spotOf(layout, path[0]).y : layout.home.y;
    return { x: -120 * unit, y: first, scale: 1, right: true };
  }
  const to = spotOf(layout, heap);
  const from = path[i - 1] ? spotOf(layout, path[i - 1]!).x : -Infinity;
  const right = to.x >= from;
  return { x: to.x + (right ? -40 : 40) * unit, y: to.y + 8 * unit, scale: 1, right };
}

/** The fox on its way to the heap `i` of its path, in three hops. */
export function foxAt(
  layout: MeadowLayout,
  path: readonly Hiding[],
  i: number,
  share: number,
): FoxStep {
  const from = foxStands(layout, path, i - 1);
  const to = foxStands(layout, path, i);
  const hop = Math.abs(Math.sin(share * 3 * Math.PI)) * 14 * layout.unit;
  return {
    ...to,
    x: from.x + (to.x - from.x) * share,
    y: from.y + (to.y - from.y) * share - hop,
  };
}

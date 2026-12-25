/** The forest's things as the deeds' ground draws them. */
import { isLarge, isLow } from '../../components/world/fit';
import type { ForestThing } from '../../engine/ownForest';
import { layForest, onGround, THING_AT, type ForestLayout } from './layout';
import type { Shape } from './pictures';

/** Every thing where it always stands. */
export const allThings = (layout: ForestLayout, shapes: Partial<Record<ForestThing, Shape>> = {}) =>
  (Object.keys(THING_AT) as ForestThing[]).map((thing) => ({
    thing,
    shape: shapes[thing],
    ...onGround(layout, THING_AT[thing]),
  }));

/** What stands along the far edge of the grass, by how far across. */
export type Edge = readonly (readonly [thing: ForestThing, across: number])[];
export const alongEdge = (layout: ForestLayout, edge: Edge, down = -0.04) =>
  edge.map(([thing, across]) => ({ thing, ...onGround(layout, [across, down]) }));
/** What one can stand half behind, a thing for each place. */
export const BEHIND: readonly ForestThing[] = ['berries', 'stump', 'meadow', 'stones', 'hazel'];
/** How much larger than in the forest they are drawn where each has to be told. */
export const grownOn = (size: { width: number; height: number }): number =>
  isLarge(size) ? 1.45 : 1.6;

/** All of the grass, and what stands on it drawn as large as it has room for. */
export function layNear(size: { width: number; height: number }): ForestLayout {
  const wide = layWide(size);
  const { width, height } = wide.ground;
  return { ...wide, unit: Math.max(wide.unit, Math.min(width / 480, height / 290, 1.5)) };
}

/** The ground without room for cards below: all of the grass, as wide as the screen or `broad` times as deep. */
export function layWide(size: { width: number; height: number }, broad = Infinity): ForestLayout {
  const whole = layForest(size);
  const top = whole.ground.top + 14;
  const height = size.height - 26 - top;
  const margin = Number.isFinite(broad) ? 40 : 0;
  const width = Math.min(size.width - margin, height * broad * (isLow(size) ? 1.7 : 1));
  return { ...whole, ground: { left: (size.width - width) / 2, top, width, height } };
}

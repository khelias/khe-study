/** Draft: the forest's things as the deeds' ground draws them. */
import { isLow } from '../../../components/world/fit';
import type { ForestThing } from '../../../engine/ownForest';
import { layForest, onGround, THING_AT, type ForestLayout } from '../layout';
import type { Shape } from '../pictures';

/** Every thing where it always stands. */
export const allThings = (layout: ForestLayout, shapes: Partial<Record<ForestThing, Shape>> = {}) =>
  (Object.keys(THING_AT) as ForestThing[]).map((thing) => ({
    thing,
    shape: shapes[thing],
    ...onGround(layout, THING_AT[thing]),
  }));

/** All of the grass, and what stands on it drawn as large as it has room for. */
export function layNear(size: { width: number; height: number }): ForestLayout {
  const wide = layWide(size);
  const { width, height } = wide.ground;
  return { ...wide, unit: Math.max(wide.unit, Math.min(width / 480, height / 290, 1.5)) };
}

/** The ground without room for cards below: all of the grass, as wide as the screen or `broad` times as deep. */
export function layWide(size: { width: number; height: number }, broad = Infinity): ForestLayout {
  const whole = layForest(size, { left: 0, top: 0, ...size });
  const top = whole.ground.top + 14;
  const height = size.height - 26 - top;
  const margin = Number.isFinite(broad) ? 40 : 0;
  const width = Math.min(size.width - margin, height * broad * (isLow(size) ? 1.7 : 1));
  return { ...whole, ground: { left: (size.width - width) / 2, top, width, height } };
}

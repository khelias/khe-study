/** Draft: the forest's things as the deeds' ground draws them. */
import type { ForestThing } from '../../../engine/ownForest';
import { onGround, THING_AT, type ForestLayout } from '../layout';
import type { Shape } from '../pictures';

/** Every thing where it always stands. */
export const allThings = (layout: ForestLayout, shapes: Partial<Record<ForestThing, Shape>> = {}) =>
  (Object.keys(THING_AT) as ForestThing[]).map((thing) => ({
    thing,
    shape: shapes[thing],
    ...onGround(layout, THING_AT[thing]),
  }));

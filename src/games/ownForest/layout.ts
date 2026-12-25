/**
 * Where the forest's things lie on a screen. The ground goes from the far edge of the grass down to what
 * is at the foot; a place on it is a share of its width and of its depth.
 */
import { clearingFrom } from '../../components/oak/layout';
import { isLarge, isLow } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import type { ForestThing } from '../../engine/ownForest';
import { clamp } from '../../utils/clamp';

export type Place = readonly [across: number, down: number];

/** Each thing has a place of its own, so the child finds it there every day. */
export const THING_AT: Readonly<Record<ForestThing, Place>> = {
  aspens: [0.5, 0],
  spruce: [0.87, 0.04],
  oldtree: [0.14, 0.09],
  birches: [0.33, 0.03],
  hazel: [0.68, 0.18],
  windthrow: [0.36, 0.36],
  mound: [0.11, 0.52],
  stones: [0.9, 0.44],
  pond: [0.62, 0.62],
  stump: [0.3, 0.74],
  berries: [0.9, 0.84],
  meadow: [0.12, 0.96],
  leaves: [0.62, 1],
};

/** What the ground is drawn for: how wide and how deep it is in units. */
const GROUND = { width: 480, depth: 290 };
export const PROMPT = 62;

export interface ForestLayout {
  clearing: { left: number; top: number; scale: number };
  unit: number;
  ground: Room;
  /** What is at the foot, or on a low screen at the right. */
  dock: Room;
}

/** What stands farther off is smaller. */
const depthScale = (down: number) => 0.84 + 0.22 * down;

/** `bar` is how far the game's bar comes down over it. */
export function layForest(
  { width, height }: { width: number; height: number },
  bar = 0,
): ForestLayout {
  const low = isLow({ width, height });
  const dockHeight = clamp(height * 0.19, 112, 190);
  const dockWidth = low ? clamp(width * 0.27, 190, 250) : Math.min(width - 16, 860);
  const dock = low
    ? { left: width - dockWidth - 8, top: bar + 6, width: dockWidth, height: height - bar - 12 }
    : {
        left: (width - dockWidth) / 2,
        top: height - dockHeight - 8,
        width: dockWidth,
        height: dockHeight,
      };
  // The trees stand up past the grass's edge, and their tops stay under the prompt.
  const edge = height * (low ? 0.5 : height > width ? 0.4 : 0.46);
  const across = low ? width - dockWidth - 16 : width;
  const depth = (low ? height - 22 : dock.top - 24) - edge;
  const unit = Math.min(across / GROUND.width, depth / GROUND.depth, (edge - bar - PROMPT) / 130);
  const wide = Math.min(across, GROUND.width * unit * 1.9);
  return {
    clearing: clearingFrom({ width, height }, edge),
    unit: Math.max(unit, isLarge({ width, height }) ? 0.8 : 0.5),
    ground: { left: (across - wide) / 2, top: edge + 10, width: wide, height: depth },
    dock,
  };
}

export const onGround = ({ ground }: Pick<ForestLayout, 'ground'>, [across, down]: Place) => ({
  x: ground.left + ground.width * across,
  y: ground.top + ground.height * down,
  scale: depthScale(down),
});

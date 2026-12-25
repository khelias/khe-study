/**
 * Where the forest's things, its animals and the cards to pick from lie on a screen. The ground goes from
 * the far edge of the grass down to the cards; a place on it is a share of its width and of its depth.
 */
import { clearingFrom, type Point } from '../../components/oak/layout';
import { isLarge, isLow } from '../../components/world/fit';
import type { Room } from '../../components/world/WorldFrame';
import type { ForestAnimal, ForestThing } from '../../engine/ownForest';
import { clamp } from '../../utils/clamp';

type Place = readonly [across: number, down: number];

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

interface Dwelling {
  /** Where it is at home and, for one that walks about, where it goes from there. */
  home: Place;
  roam?: Place;
  /** How far over the ground it sits, in units. */
  up?: number;
  size: number;
}

export const DWELLINGS: Readonly<Record<ForestAnimal, Dwelling>> = {
  mouse: { home: [0.4, 0.8], roam: [0.22, 0.86], size: 0.5 },
  squirrel: { home: [0.8, 0.2], size: 0.62 },
  rabbit: { home: [0.71, 0.36], roam: [0.53, 0.44], size: 0.7 },
  woodpecker: { home: [0.21, 0.092], up: 128, size: 0.55 },
  fox: { home: [0.22, 0.56], roam: [0.42, 0.55], size: 0.85 },
  beaver: { home: [0.78, 0.7], roam: [0.62, 0.8], size: 0.75 },
  moose: { home: [0.46, 0.14], roam: [0.56, 0.26], size: 1.15 },
  owl: { home: [0.12, 0.094], up: 66, size: 0.56 },
  'flying-squirrel': { home: [0.185, 0.093], up: 178, size: 0.5 },
  lynx: { home: [0.27, 0.4], roam: [0.47, 0.44], size: 0.88 },
  frog: { home: [0.48, 0.68], roam: [0.44, 0.8], size: 0.52 },
  hedgehog: { home: [0.76, 1], roam: [0.7, 0.88], size: 0.62 },
  snail: { home: [0.8, 0.5], size: 0.42 },
  duck: { home: [0.65, 0.62], size: 0.62 },
  bat: { home: [0.24, 0.095], up: 236, size: 0.55 },
  bear: { home: [0.4, 0.28], roam: [0.24, 0.26], size: 1.05 },
};

/** Where a guest waits to be told where to live. */
export const GUEST_AT: Place = [0.5, 0.83];

/** What the ground is drawn for: how wide and how deep it is in units. */
const GROUND = { width: 480, depth: 290 };
const PROMPT = 62;
const GAP = 10;

export interface ForestLayout {
  clearing: { left: number; top: number; scale: number };
  unit: number;
  ground: Room;
  guest: Point & { scale: number };
  /** Where the cards lie, and the button that goes on. */
  dock: Room;
}

/** What stands farther off is smaller. */
const depthScale = (down: number) => 0.84 + 0.22 * down;

export function layForest(screen: { width: number; height: number }, safe: Room): ForestLayout {
  const low = isLow(safe);
  const bottom = safe.top + safe.height;
  const dockHeight = low ? 0 : clamp(safe.height * 0.19, 112, 190);
  const dockWidth = low ? clamp(safe.width * 0.27, 190, 250) : Math.min(safe.width - 16, 860);
  const dock = low
    ? {
        left: safe.left + safe.width - dockWidth - 8,
        top: safe.top + 6,
        width: dockWidth,
        height: safe.height - 12,
      }
    : {
        left: safe.left + (safe.width - dockWidth) / 2,
        top: bottom - dockHeight - 8,
        width: dockWidth,
        height: dockHeight,
      };
  // The trees stand up past the grass's edge, and their tops stay under the prompt.
  const edge = low
    ? screen.height * 0.5
    : screen.height * (screen.height > screen.width ? 0.4 : 0.46);
  const width = low ? safe.width - dockWidth - 16 : safe.width;
  const depth = (low ? bottom - 22 : dock.top - 24) - edge;
  const sky = edge - safe.top - PROMPT;
  const unit = Math.min(width / GROUND.width, depth / GROUND.depth, sky / 130);
  const wide = Math.min(width, GROUND.width * unit * 1.9);
  const ground = {
    left: safe.left + (width - wide) / 2,
    top: edge + 10,
    width: wide,
    height: depth,
  };
  return {
    clearing: clearingFrom(screen, edge),
    unit: Math.max(unit, isLarge(safe) ? 0.8 : 0.5),
    ground,
    guest: placed(ground, GUEST_AT),
    dock,
  };
}

function placed(ground: Room, [across, down]: Place): Point & { scale: number } {
  return {
    x: ground.left + ground.width * across,
    y: ground.top + ground.height * down,
    scale: depthScale(down),
  };
}

export const onGround = ({ ground }: ForestLayout, place: Place) => placed(ground, place);

/** The cards side by side, or in two columns on a low screen. */
export function layCards({ dock }: ForestLayout, count: number, low: boolean): Room[] {
  const columns = low ? 2 : count;
  const rows = Math.ceil(count / columns);
  const width = Math.min((dock.width - GAP * (columns - 1)) / columns, low ? Infinity : 176);
  const height = Math.min((dock.height - GAP * (rows - 1)) / rows, low ? 128 : Infinity);
  const from = {
    x: dock.left + (dock.width - (columns * width + (columns - 1) * GAP)) / 2,
    y: dock.top + (dock.height - (rows * height + (rows - 1) * GAP)) / 2,
  };
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, count - row * columns);
    const shift = ((columns - inRow) * (width + GAP)) / 2;
    return {
      left: from.x + shift + (i % columns) * (width + GAP),
      top: from.y + row * (height + GAP),
      width,
      height,
    };
  });
}

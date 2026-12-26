import places from './places.json';

/**
 * How a scene of `art/home.py`, `art/camp.py` or `art/map.py` lies on the screen. A scene is 1860 by 844 units, drawn round a phone of
 * 390 by 844 whose left edge is x 0, so a place has the same coordinates on every screen.
 */
export const SCENE = { width: 1860, height: 844, phone: 390 };

interface Box {
  width: number;
  height: number;
}

export interface Keep {
  /** The scene's lowest row, in its units, that has to stay clear of what lies over the bottom. */
  foot: number;
  /** Pixels the buttons and cards take at the bottom of the screen. */
  below: number;
  /** What lies there is a sheet over the whole width, so the scene is only seen above it. */
  sheet?: boolean;
  /** On a low screen those stand in a column this wide beside the scene, margins and all, */
  beside: number;
  /** and these rows fill the height. */
  low: { top: number; bottom: number };
  /** What lies in the middle of the screen, where it is not the phone's own middle. */
  middle?: number;
}

interface SceneFit {
  scale: number;
  /** Where the phone's top left corner of the scene lies, in pixels. */
  left: number;
  top: number;
  /** The screen is too low for anything below the scene. */
  low: boolean;
}

/** Where the game's thing stands in the arrival scene. */
export const PLACES = places;
/** Where Lallipall comes to there, right of the stump. */
export const HIS_ARRIVAL = { x: 296, y: 541, size: 0.92 };
/** Down to the hull of the boat and the ice hole, the lowest a child can pick. */
export const CAMP_KEEP: Keep = {
  foot: 638,
  below: 236,
  beside: 300,
  low: { top: 168, bottom: 648 },
};
export const MAP_KEEP: Keep = { foot: 780, below: 40, beside: 0, low: { top: 50, bottom: 790 } };
export const ARRIVAL_KEEP: Keep = {
  foot: 530,
  // Between the flag and Lallipall, so that he is whole on a narrow phone under tall cards.
  middle: 222,
  below: 290,
  beside: 300,
  low: { top: 220, bottom: 590 },
};

const LOW = 521;

/** A sheet's tail towards who says it, in the scene's rows (`.home-says`). */
export const TAIL = 18;

/** Over a sheet the scene shows at least this many of its rows. */
const SHEET_ROWS = 420;

export function fitScene(box: Box, keep: Keep): SceneFit {
  const { middle = SCENE.phone / 2 } = keep;
  /** The scene's right edge never comes in from the screen's. */
  const leftIn = (width: number, scale: number) =>
    Math.max(width / 2 - middle * scale, box.width - ((SCENE.width + SCENE.phone) / 2) * scale);
  const low = box.height < LOW && box.width > box.height;
  const across = box.width / SCENE.width;
  if (low) {
    const scale = Math.max(across, box.height / (keep.low.bottom - keep.low.top));
    return {
      scale,
      left: leftIn(box.width - keep.beside, scale),
      top: -keep.low.top * scale,
      low,
    };
  }
  if (keep.sheet) {
    const clear = Math.max(0, box.height - keep.below);
    const foot = keep.foot + TAIL;
    const scale = Math.max(
      across,
      clear / foot,
      Math.min(box.width / SCENE.phone, clear / SHEET_ROWS),
    );
    return {
      scale,
      left: leftIn(box.width, scale),
      top: clear - foot * scale,
      low,
    };
  }
  const scale = Math.max(
    across,
    box.height / SCENE.height,
    keep.below / (SCENE.height - keep.foot),
  );
  return {
    scale,
    left: leftIn(box.width, scale),
    top: Math.min(0, box.height - keep.below - keep.foot * scale),
    low,
  };
}

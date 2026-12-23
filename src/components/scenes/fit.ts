import places from './places.json';

/**
 * How a scene of `art/home.py` lies on the screen. A scene is 1860 by 844 units, drawn round a phone of
 * 390 by 844 whose left edge is x 0, so a place has the same coordinates on every screen.
 */
export const SCENE = { width: 1860, height: 844, phone: 390 };

interface Box {
  width: number;
  height: number;
}

interface Keep {
  /** The scene's lowest row, in its units, that has to stay clear of what lies over the bottom. */
  foot: number;
  /** Pixels the buttons and cards take at the bottom of the screen. */
  below: number;
  /** On a low screen those stand beside the scene instead, and these rows fill the height. */
  low: { top: number; bottom: number };
}

interface SceneFit {
  scale: number;
  /** Where the phone's top left corner of the scene lies, in pixels. */
  left: number;
  top: number;
  /** The screen is too low for anything below the scene. */
  low: boolean;
}

/** Where things stand in each scene, from `art/home.py`. */
export const PLACES = places;
export const HOME_KEEP: Keep = { foot: 650, below: 176, low: { top: 288, bottom: 690 } };
export const ARRIVAL_KEEP: Keep = { foot: 530, below: 290, low: { top: 220, bottom: 590 } };

const LOW = 521;
/** What the column beside the scene takes on a low screen, buttons and margins together. */
const BESIDE = 300;

export function fitScene(box: Box, keep: Keep): SceneFit {
  const low = box.height < LOW && box.width > box.height;
  const across = box.width / SCENE.width;
  if (low) {
    const scale = Math.max(across, box.height / (keep.low.bottom - keep.low.top));
    return {
      scale,
      left: (box.width - BESIDE - SCENE.phone * scale) / 2,
      top: -keep.low.top * scale,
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
    left: (box.width - SCENE.phone * scale) / 2,
    top: Math.min(0, box.height - keep.below - keep.foot * scale),
    low,
  };
}

import { BACKGROUND } from './pictures';

/** The stage in its own units (ADR 0008), the ones `art/world.py` draws in. */
export const STAGE = { width: 390, height: 640 };
/** Under this height, in pixels, a screen is low: a phone on its side. */
export const LOW_HEIGHT = 460;
export const isLow = (safe: { width: number; height: number }): boolean =>
  safe.height < LOW_HEIGHT && safe.width > safe.height;
/** A tablet or a desktop, where what is touched and read is larger (`min-width: 768px`, not low). */
export const isLarge = (safe: { width: number; height: number }): boolean =>
  safe.width >= 768 && !isLow(safe);
/** Extra vertical room for the larger prompt card there. */
export const promptExtra = (safe: { width: number; height: number }): number =>
  isLarge(safe) ? 28 : 0;
/** Where the scene ends and the side part begins, and the empty air above the scene. */
const SPLIT = 440;
const AIR = 88;
/** From below the scene to its right, for the part the child takes things from. */
export const SIDE_SHIFT = { x: 372, y: SPLIT - STAGE.height };

interface StageFit {
  scale: number;
  left: number;
  top: number;
  beside: boolean;
}

/** How the stage lies in a box of `width` by `height` pixels: the way that shows it clearly larger. */
export function fitStage(width: number, height: number): StageFit {
  const wide = STAGE.width + SIDE_SHIFT.x;
  const besideScale = Math.min(height / (SPLIT - AIR), width / wide);
  const belowScale = Math.min(width / STAGE.width, height / STAGE.height);
  const beside = besideScale > belowScale * 1.2;
  const scale = beside ? besideScale : belowScale;
  return {
    scale,
    left: (width - (beside ? wide : STAGE.width) * scale) / 2,
    top: height - (beside ? SPLIT : STAGE.height) * scale,
    beside,
  };
}

/** Where the lake lies behind the stage, in stage units: always past every edge of the screen. */
export function fitLake(box: { width: number; height: number }, fit: StageFit, crossed: number) {
  const screen = {
    left: -fit.left / fit.scale,
    top: -fit.top / fit.scale,
    width: box.width / fit.scale,
    // The lake was drawn to the stage's foot; it goes lower only behind a phone's home bar.
    bottom: Math.max(STAGE.height, (box.height - fit.top) / fit.scale),
  };
  const grow = Math.max(
    1,
    (screen.width * 1.12) / BACKGROUND.width,
    (screen.bottom - screen.top) / BACKGROUND.height,
  );
  const width = BACKGROUND.width * grow;
  return {
    width,
    height: BACKGROUND.height * grow,
    top: screen.bottom - BACKGROUND.height * grow,
    left: screen.left - crossed * (width - screen.width),
  };
}

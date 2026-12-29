/** Sizes the physics, the tricks and the picture share, in metres and seconds. */

/** One step of the physics. */
export const TICK = 1 / 90;
export const GRAVITY = 15;
/** How high the water, or the ice, is. */
export const WATER = -0.62;
export const RADIUS = 0.78;
export const CRATE = 0.92;
/** Seconds the crate after a level is on its way down. */
export const FALLS = 0.55;
/** Seconds after the crate opens when a hat that was in it is on his head. */
export const HAT_LANDS = 1.5;
/** Where the animals stand. */
export const SHORE = WATER + 0.16;

/** How far off, and how high above its feet, an animal catches him. */
export const REACH = {
  hedgehog: { reach: 1, mid: 0.8 },
  frog: { reach: 1.05, mid: 0.9 },
  moose: { reach: 1.25, mid: 1.6 },
  bear: { reach: 1.45, mid: 1.5 },
  hare: { reach: 1, mid: 1.1 },
  crane: { reach: 1.1, mid: 1.7 },
} as const;

/** The turn from one way to another, the shorter way round. */
export const turnBetween = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

export interface Point {
  x: number;
  y: number;
  z: number;
}

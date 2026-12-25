/** Draft: how a flying squirrel glides, in shares of a tree's height. */
import type { RngFunction } from '../../../types/game';

/** How far the next tree stands, and how much lower a glide ends. */
export const APART = 0.62;
export const DROPS = 0.24;
/** Where a glide can be begun. */
export const LOWEST = 0.12;
export const HIGHEST = 0.95;
/** The woodpecker's old hollow in the last tree. */
export const HOLLOW = 0.69;

export interface Glide {
  /** Where it has to land, and how far off that is still right. */
  at: number;
  near: number;
  /** What the wind adds to the drop. */
  wind: number;
}

export const glidesAt = (level: number): number => (level < 3 ? 4 : 5);

export function dealGlides(level: number, rng: RngFunction): Glide[] {
  const count = glidesAt(level);
  const near = Math.max(0.055, 0.12 - level * 0.011);
  return Array.from({ length: count }, (_, i) => {
    const wind = level < 4 ? 0 : (rng() < 0.5 ? -1 : 1) * (0.05 + rng() * 0.05);
    if (i === count - 1) return { at: HOLLOW, near, wind: Math.min(0, wind) };
    // The right height lies well under the top, whatever the wind.
    return { at: Math.min(0.3 + rng() * 0.36, HIGHEST - DROPS - near - wind), near, wind };
  });
}

export const landsAt = (from: number, { wind }: Glide): number => from - DROPS - wind;
export const isRight = (from: number, glide: Glide): boolean =>
  Math.abs(landsAt(from, glide) - glide.at) <= glide.near;

/** Up while it is held, and down again from the top, so that no height is out of reach. */
export function climbed(from: number, up: boolean, by: number): { at: number; up: boolean } {
  const at = from + (up ? by : -by);
  if (at >= HIGHEST) return { at: HIGHEST, up: false };
  if (at <= LOWEST) return { at: LOWEST, up: true };
  return { at, up };
}

import type { Constellation } from '../../../types/game';
import { angleBetween, applyMat3, equatorialVector, skyMatrix, type Vec3 } from './astro';
import { brightStar } from './brightStars';
import { tangentPoints, type Point } from './frame';

/** A constellation as it stands in the sky at a moment. */
export interface SkyFigure {
  id: string;
  /** Each star's direction, in the order of the lines. */
  stars: readonly Vec3[];
  /** Which two stars each line joins. */
  lines: readonly (readonly [number, number])[];
  centre: Vec3;
  /** Degrees from the centre to the farthest star. */
  radius: number;
  /** Its stars in the plane its picture is drawn on. */
  plane: readonly Point[];
}

export function skyFigure({ id, lines, centre }: Constellation, utcMs: number): SkyFigure {
  const matrix = skyMatrix(utcMs);
  const hips = [...new Set(lines.flat())];
  const plane = tangentPoints(hips);
  const middle = applyMat3(matrix, equatorialVector(centre.ra, centre.dec));
  const stars = hips.map((hip) => {
    const { ra, dec } = brightStar(hip);
    return applyMat3(matrix, equatorialVector(ra, dec));
  });
  return {
    id,
    stars,
    lines: lines.map(([a, b]) => [hips.indexOf(a), hips.indexOf(b)] as const),
    centre: middle,
    radius: Math.max(...stars.map((star) => angleBetween(star, middle))),
    plane: hips.map((hip) => plane.get(hip)!),
  };
}

import {
  fallSpeed,
  leafX,
  MOUTH,
  nextLetter,
  sameLetter,
  type Fall,
  type FallAim,
} from '../engine/leafFall';
import type { WordCascadeProblem } from '../types/game';

/** Leads the squirrel as a child who can spell does: under the right leaf, clear of the others. */
export function leadSquirrel(
  world: Fall,
  problem: WordCascadeProblem,
  wrong = false,
): NonNullable<FallAim> {
  const needed = nextLetter(problem, world);
  const mouth = world.field.height - MOUTH;
  const speed = fallSpeed(problem.level, world.field);
  const falling = world.leaves
    .filter(({ y }) => y < mouth)
    .sort((a, b) => b.y - a.y)
    .map((leaf) => ({
      x: leafX(problem.level, world, leaf, (mouth - leaf.y) / speed),
      left: mouth - leaf.y,
      fits: leaf.letter !== '' && needed !== undefined && sameLetter(leaf.letter, needed) !== wrong,
    }));
  const target = falling.find(({ fits }) => fits)?.x ?? world.x;
  // One that would fall in first is let by, and so is one on the way there.
  const inWay = falling.find(
    ({ x, left, fits }) =>
      !fits &&
      ((left < speed * 0.4 && Math.abs(x - target) < 44) ||
        (left < speed * 0.12 && Math.abs(x - world.x) < 50)),
  );
  if (!inWay) return { to: target };
  const side = (Math.abs(inWay.x - world.x) > 8 ? world.x : target) >= inWay.x ? 1 : -1;
  const to = inWay.x + side * 60;
  return { to: to < 40 || to > world.field.width - 40 ? inWay.x - side * 60 : to };
}

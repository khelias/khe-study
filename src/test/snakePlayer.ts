import { fitsNext } from '../engine/mathSnake';
import { nearestBerry, RADIUS, type Aim, type Meadow, type Spot } from '../engine/snakeMeadow';
import type { MathSnakeProblem } from '../types/game';

/**
 * Leads the snake as a child who knows the answer does: to berries and the big apple, then to the right
 * apple, round the others and what pricks.
 */
export function leadSnake(world: Meadow, { tasks }: MathSnakeProblem, wrong = false): Aim {
  const task = tasks[world.task]!;
  const { head, apples, eaten } = world;
  const fits = (id: number, value: number) =>
    fitsNext(
      task,
      eaten,
      value,
      apples.filter((one) => one.id !== id).map((one) => one.value),
    );
  const far = (a: Spot) => Math.hypot(a.x - head.x, a.y - head.y);
  const [answer] = apples
    .filter(({ id, value }) => fits(id, value) !== wrong)
    .sort((a, b) => far(a) - far(b));
  const berry = world.hungry > 0 ? nearestBerry(world) : undefined;
  const target: Spot | undefined = world.big ?? berry ?? answer;
  if (!target) return null;
  const shy: [Spot, number][] = [
    ...apples.filter((one) => one !== target).map((one): [Spot, number] => [one, 48]),
    ...world.hedgehogs
      .filter(({ away }) => away <= 0)
      .map((one): [Spot, number] => [{ x: one.x + one.way * 14, y: one.y }, 60]),
    ...world.stones.map((one): [Spot, number] => [one, 52]),
    ...world.burrows.flat().map((one): [Spot, number] => [one, RADIUS.burrow]),
  ];
  const to = Math.atan2(target.y - head.y, target.x - head.x);
  const reach = Math.min(170, far(target));
  let best = to;
  let least = Infinity;
  for (let k = 0; k < 48; k++) {
    const way = to + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 24;
    let cost = Math.abs(way - to);
    for (let along = 12; along <= reach; along += 12) {
      const at = { x: head.x + Math.cos(way) * along, y: head.y + Math.sin(way) * along };
      for (const [one, size] of shy) {
        if (Math.hypot(one.x - at.x, one.y - at.y) < size) cost += 60 / along;
      }
    }
    if (cost < least) [best, least] = [way, cost];
  }
  return { way: best };
}

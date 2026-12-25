/** Draft: the jay's deed. The child hides acorns in autumn and digs them out of the snow from memory. */
import { shuffle } from '../../../engine/rng';
import type { ForestThing } from '../../../engine/ownForest';
import type { RngFunction } from '../../../types/game';

/** A share of the ground's width and of its depth. */
export type Spot = readonly [across: number, down: number];

export interface Wood {
  things: readonly { thing: ForestThing; at: Spot }[];
  /** Where an acorn can be hidden. */
  spots: readonly Spot[];
}

/** Wrong digs until the jay flies off. */
export const TRIES = 3;
export const SPOTS = 12;
const THINGS: readonly ForestThing[] = [
  'stump',
  'stones',
  'windthrow',
  'mound',
  'berries',
  'meadow',
  'hazel',
  'spruce',
  'birches',
];
const TALL: readonly ForestThing[] = ['hazel', 'spruce', 'birches'];
const COLUMNS = 5;
const ROWS = 4;

export const acornsAt = (level: number): number => Math.min(8, 3 + level);
/** It snows once more when so many are found. */
export const snowsAgainAt = (level: number): number | null =>
  level < 3 ? null : Math.ceil(acornsAt(level) / 2);

/** A forest laid anew: five things and the places between them, each in a square of its own. */
export function layWood(rng: RngFunction): Wood {
  const squares = shuffle(
    Array.from(
      { length: COLUMNS * ROWS },
      (_, i) => [i % COLUMNS, Math.floor(i / COLUMNS)] as const,
    ),
    rng,
  );
  const inside = ([column, row]: readonly [number, number], loose: number): Spot => [
    (column + 0.5 + (rng() - 0.5) * loose) / COLUMNS,
    (row + 0.5 + (rng() - 0.5) * loose) / ROWS,
  ];
  const kinds = shuffle([...THINGS], rng);
  const things: { thing: ForestThing; at: Spot }[] = [];
  const left = [...squares];
  for (const thing of [
    ...kinds.filter((k) => TALL.includes(k)).slice(0, 2),
    ...kinds.filter((k) => !TALL.includes(k)).slice(0, 3),
  ]) {
    // What is tall stands at the back, or it would hide what lies behind it.
    const i = left.findIndex(([, row]) => (TALL.includes(thing) ? row === 0 : row > 0));
    things.push({ thing, at: inside(left.splice(i, 1)[0]!, 0.2) });
  }
  return { things, spots: left.slice(0, SPOTS).map((square) => inside(square, 0.36)) };
}

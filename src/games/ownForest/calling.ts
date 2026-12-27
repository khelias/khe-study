/** How the three rounds of listening go. */
import { YEAR, type ForestAnimal, type ForestThing } from '../../engine/ownForest';
import { shuffle } from '../../engine/rng';
import type { RngFunction } from '../../types/game';
import { CALLS, callsIn } from './calls';
import { aboutIn, member, memoryOf } from './cast';
import type { Place } from './layout';
import { restedFirst, type Rested } from '../../engine/rested';

/** Those a child has most likely heard before. */
export const KNOWN: readonly ForestAnimal[] = [
  'cuckoo',
  'duck',
  'wolf',
  'owl',
  'frog',
  'raven',
  'woodpecker',
  'boar',
  'jay',
  'tit',
];

/** Who calls unseen, and the faces to choose from. */
export interface Unseen {
  caller: ForestAnimal;
  faces: readonly ForestAnimal[];
}
export interface Listening {
  unseen: readonly [Unseen, Unseen];
  /** Behind what everyone hides in the last round, the one who asked among them. */
  hidden: readonly { id: ForestAnimal; by: Covert }[];
}

export const COVERTS = {
  hazel: [0.2, 0.3],
  berries: [0.82, 0.22],
  spruce: [0.5, 0.06],
  meadow: [0.24, 0.78],
  windthrow: [0.72, 0.8],
  stones: [0.5, 0.5],
} as const satisfies Partial<Record<ForestThing, Place>>;
export type Covert = keyof typeof COVERTS;

export const facesAt = (level: number): number => (level < 2 ? 3 : level < 4 ? 4 : 5);
export const hiddenAt = (level: number): number => Math.min(6, 3 + Math.floor((level - 1) / 2));

/**
 * Two call unseen, and are told by their voice alone; then both hide again with the one who asked, so that
 * one can be found even by a child who has never heard it.
 */
export function dealListening(
  asker: ForestAnimal,
  level: number,
  step: number,
  rested: Rested,
  rng: RngFunction,
): Listening {
  const { month, dark } = YEAR[step]!;
  const memory = memoryOf('voice');
  const others = restedFirst(
    aboutIn(month, dark).flatMap(({ id }) => (id !== asker && callsIn(id, month) ? [id] : [])),
    memory,
    rested,
    rng,
  );
  // At first those most likely known, but one not asked of yet comes before any that was.
  const turn = (id: ForestAnimal) =>
    rested.rankOf(memory(id)) > 0 ? 2 : KNOWN.includes(id) ? 0 : 1;
  const callers = level < 3 ? [...others].sort((a, b) => turn(a) - turn(b)) : others;
  const [first, second] = [callers[0]!, callers[1]!];
  const faces = (caller: ForestAnimal): ForestAnimal[] => {
    const alike = (id: ForestAnimal) => (CALLS[id]!.like === CALLS[caller]!.like ? 1 : 0);
    const rest = others
      .filter((id) => id !== caller)
      .sort((a, b) => (level < 4 ? alike(a) - alike(b) : alike(b) - alike(a)));
    return shuffle([caller, ...rest.slice(0, facesAt(level) - 1)], rng);
  };
  const more = callers.slice(2, hiddenAt(level) - 1);
  const coverts = shuffle(Object.keys(COVERTS) as Covert[], rng);
  return {
    unseen: [
      { caller: first, faces: faces(first) },
      { caller: second, faces: faces(second) },
    ],
    hidden: shuffle([asker, first, second, ...more], rng).map((id, i) => ({ id, by: coverts[i]! })),
  };
}

/** Where one calls from while it is not seen: up in a tree, by the water, or low in a thicket. */
export const covertOf = (id: ForestAnimal): ForestThing =>
  (({ tree: 'spruce', water: 'meadow', ground: 'hazel' }) as const)[member(id).haunt];

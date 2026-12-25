/**
 * Oma mets: who and what is in the learner's forest, its year, and what is kept of it. Pure and without
 * words; the pack holds the facts and the words, and the game's folder how the helps are dealt.
 */
import { isRecord } from '../utils/isRecord';

export const FOREST_THINGS = [
  'spruce',
  'oldtree',
  'hazel',
  'stump',
  'leaves',
  'pond',
  'aspens',
  'birches',
  'berries',
  'meadow',
  'mound',
  'stones',
  'windthrow',
] as const;
export type ForestThing = (typeof FOREST_THINGS)[number];
/** The hollow a woodpecker made is in the old tree. */
export type ForestHome = ForestThing | 'hollow';

export const FOREST_ANIMALS = [
  'mouse',
  'squirrel',
  'rabbit',
  'woodpecker',
  'fox',
  'beaver',
  'moose',
  'owl',
  'flying-squirrel',
  'lynx',
  'frog',
  'hedgehog',
  'snail',
  'duck',
  'bat',
  'bear',
  'wolf',
  'boar',
  'roe-deer',
  'marten',
  'tit',
  'bullfinch',
  'badger',
  'raccoon-dog',
  'otter',
  'stoat',
  'mole',
  'red-deer',
  'capercaillie',
  'raven',
  'jay',
  'crane',
  'cuckoo',
  'crossbill',
  'hawk',
  'adder',
  'lizard',
  'ant',
  'ladybird',
  'butterfly',
] as const;
export type ForestAnimal = (typeof FOREST_ANIMALS)[number];

// --- the time

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn'];
/** Winter is December to February. */
export const seasonOf = (month: number): Season => SEASONS[Math.floor((month % 12) / 3)]!;

/** Sunrise and sunset in Tallinn in the middle of each month, by the clock on the wall. */
const SUN: readonly (readonly [rise: number, set: number])[] = [
  [9.1, 15.9],
  [8, 17.2],
  [6.7, 18.4],
  [6.1, 20.6],
  [4.8, 21.8],
  [4.1, 22.7],
  [4.5, 22.4],
  [5.6, 21.1],
  [6.8, 19.6],
  [8, 18.1],
  [8.2, 15.9],
  [9.1, 15.3],
];
export const isNight = ({ month, hour }: { month: number; hour: number }): boolean => {
  const [rise, set] = SUN[month - 1]!;
  return hour < rise || hour >= set;
};

/** The forest's own year: a month for each season in which everyone of it is about, by day and then in the dark. */
export const YEAR: readonly { month: number; dark: boolean }[] = [1, 5, 7, 9].flatMap((month) => [
  { month, dark: false },
  { month, dark: true },
]);
export const stepAt = (month: number, dark: boolean): number =>
  SEASONS.indexOf(seasonOf(month)) * 2 + (dark ? 1 : 0);

// --- the forest

/** The kinds of help, each a game of its own. */
export const KINDS = [
  'tracks',
  'young',
  'storm',
  'hungry',
  'riddle',
  'voice',
  'night',
  'dam',
  'acorns',
  'hunt',
  'glide',
  'dig',
  'honey',
] as const;
export type Kind = (typeof KINDS)[number];

/** What a page of the forest book can hold; each is won by a help. */
export const PARTS = ['family', 'track', 'voice', 'food', 'home', 'fact'] as const;
export type Part = (typeof PARTS)[number];

/** One who asks for help, and with what. */
export interface Need {
  id: ForestAnimal;
  kind: Kind;
  done?: boolean;
}

export interface Forest {
  /** Its place in its year; none before the first visit. */
  step?: number;
  needs: readonly Need[];
  /** The parts won, by animal. */
  book: Readonly<Partial<Record<ForestAnimal, readonly Part[]>>>;
  /** How many helps of each kind have been played to the end. */
  helps: Readonly<Partial<Record<Kind, number>>>;
  /** The last helps, the latest first. */
  last: readonly Need[];
  met: readonly ForestAnimal[];
  /** Oaks that grew from the jay's lost acorns, and whether the beaver has its lodge. */
  oaks: number;
  lodge: boolean;
}
export const EMPTY_FOREST: Forest = {
  needs: [],
  book: {},
  helps: {},
  last: [],
  met: [],
  oaks: 0,
  lodge: false,
};
export const MOST_OAKS = 12;
export const withOaks = (forest: Forest, more: number): Forest => ({
  ...forest,
  oaks: Math.min(MOST_OAKS, forest.oaks + more),
});

const isId = (one: unknown): one is ForestAnimal =>
  (FOREST_ANIMALS as readonly unknown[]).includes(one);
const list = (one: unknown): readonly unknown[] => (Array.isArray(one) ? one : []);
const count = (one: unknown): number =>
  typeof one === 'number' && Number.isFinite(one) ? Math.max(0, Math.floor(one)) : 0;
const needsOf = (some: unknown): Need[] =>
  list(some)
    .filter(isRecord)
    .flatMap(({ id, kind: named, done }) => {
      const kind = KINDS.find((one) => one === named);
      return isId(id) && kind ? [{ id, kind, ...(done === true && { done }) }] : [];
    });

/** A stored forest as a whole one: what is malformed or unknown is left out alone. */
export function normalizeForest(value: unknown): Forest {
  if (!isRecord(value)) return EMPTY_FOREST;
  const { step, book, helps } = value;
  return {
    ...(typeof step === 'number' && YEAR[step] !== undefined && { step }),
    needs: needsOf(value.needs),
    book: Object.fromEntries(
      Object.entries(isRecord(book) ? book : {})
        .filter(([id]) => isId(id))
        .map(([id, parts]) => [id, PARTS.filter((part) => list(parts).includes(part))]),
    ),
    helps: Object.fromEntries(
      KINDS.flatMap((kind) => {
        const times = isRecord(helps) ? count(helps[kind]) : 0;
        return times > 0 ? [[kind, times]] : [];
      }),
    ),
    last: needsOf(value.last),
    met: list(value.met).filter(isId),
    oaks: Math.min(MOST_OAKS, count(value.oaks)),
    lodge: value.lodge === true,
  };
}

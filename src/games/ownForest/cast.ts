/** Everyone who may be met in Oma mets: when each is about, where it is looked for and how it is drawn. */
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import { FOREST_ANIMALS, type ForestAnimal, type Kind } from '../../engine/ownForest';

/** Where one is looked for: up in a tree, by the water, or anywhere on the ground. */
export type Haunt = 'tree' | 'water' | 'ground';

export interface Member {
  id: ForestAnimal;
  /** First and last month it is seen; all year when left out. */
  months?: readonly [first: number, last: number];
  /** Out in the light, and out in the dark. */
  light: boolean;
  dark: boolean;
  haunt: Haunt;
  /** Its size beside the others'. */
  size: number;
  /** It has steps drawn, so it can run off. */
  walks: boolean;
}

const IN_TREES: readonly ForestAnimal[] = [
  'squirrel',
  'woodpecker',
  'owl',
  'flying-squirrel',
  'bat',
  'marten',
  'tit',
  'bullfinch',
  'raven',
  'jay',
  'cuckoo',
  'crossbill',
  'hawk',
];
const BY_WATER: readonly ForestAnimal[] = ['beaver', 'frog', 'duck', 'otter', 'crane'];
const WALKS: readonly ForestAnimal[] = [
  'mouse',
  'rabbit',
  'fox',
  'beaver',
  'moose',
  'lynx',
  'frog',
  'hedgehog',
  'bear',
  'wolf',
  'boar',
  'roe-deer',
  'marten',
];
const SIZES: Readonly<Record<ForestAnimal, number>> = {
  mouse: 0.55,
  squirrel: 0.66,
  rabbit: 0.72,
  woodpecker: 0.6,
  fox: 0.86,
  beaver: 0.8,
  moose: 1.12,
  owl: 0.66,
  'flying-squirrel': 0.6,
  lynx: 0.9,
  frog: 0.56,
  hedgehog: 0.64,
  snail: 0.5,
  duck: 0.66,
  bat: 0.6,
  bear: 1.02,
  wolf: 0.95,
  boar: 0.95,
  'roe-deer': 0.9,
  marten: 0.72,
  tit: 0.62,
  bullfinch: 0.64,
  badger: 0.86,
  'raccoon-dog': 0.84,
  otter: 0.84,
  stoat: 0.68,
  mole: 0.66,
  'red-deer': 1.02,
  capercaillie: 0.86,
  raven: 0.72,
  jay: 0.7,
  crane: 0.95,
  cuckoo: 0.66,
  crossbill: 0.64,
  hawk: 0.76,
  adder: 0.72,
  lizard: 0.62,
  ant: 0.5,
  ladybird: 0.5,
  butterfly: 0.56,
};

export const CAST: readonly Member[] = FOREST_ANIMALS.map((id) => {
  const { months, hours } = ANIMAL_ITEMS[id];
  return {
    id,
    months,
    light: hours !== 'night',
    dark: hours !== 'day',
    haunt: IN_TREES.includes(id) ? 'tree' : BY_WATER.includes(id) ? 'water' : 'ground',
    size: SIZES[id],
    walks: WALKS.includes(id),
  };
});

export const member = (id: ForestAnimal): Member => CAST.find((one) => one.id === id)!;

/** Who is about in this month, in the light or in the dark. */
export const aboutIn = (month: number, dark: boolean): Member[] =>
  CAST.filter(
    ({ months, ...one }) =>
      (dark ? one.dark : one.light) && (!months || (month >= months[0] && month <= months[1])),
  );

/** Under what name one is kept in the learner's memory: each kind of help remembers its own. */
export const memoryOf = (kind: Kind) => (id: ForestAnimal) => `${kind}:${id}`;

/**
 * Draft: who eats what, and how it comes by. What an animal is offered as wrong is what it surely leaves alone;
 * what it may eat now and then is on neither list, so that nothing untrue is said. The right ones rest on the
 * sources of its page.
 */
import { seasonOf, type ForestThing, type Season } from '../../../engine/ownForest';
import type { RngFunction } from '../../../types/game';

/** Drawn for this game, or one of the cast that is caught. */
const GROWS = [
  'grass',
  'leaves',
  'twig',
  'bark',
  'berries',
  'nut',
  'cone',
  'mushroom',
  'seeds',
  'catkins',
  'needles',
  'waterweed',
  'flower',
  'root',
  'honey',
  'acorn',
] as const;
const CREEPS = ['worm', 'beetle', 'spider', 'caterpillar', 'aphid', 'fish'] as const;
/** These run across the clearing. */
const RUNS = ['mouse', 'rabbit', 'frog', 'snail', 'squirrel', 'roe-deer', 'duck'] as const;
export const FOODS = [...GROWS, ...CREEPS, ...RUNS] as const;
export type Food = (typeof FOODS)[number];
export const runs = (food: Food): boolean => (RUNS as readonly Food[]).includes(food);

/** What is not eaten, as "Siil ei söö ...". */
export const EATEN: Readonly<Record<Food, string>> = {
  grass: 'rohtu',
  leaves: 'lehti',
  twig: 'oksi',
  bark: 'puukoort',
  berries: 'marju',
  nut: 'pähkleid',
  cone: 'käbisid',
  mushroom: 'seeni',
  seeds: 'seemneid',
  catkins: 'urbi',
  needles: 'okkaid',
  waterweed: 'veetaimi',
  flower: 'õisi',
  root: 'juuri',
  honey: 'mett',
  acorn: 'tammetõrusid',
  worm: 'vihmausse',
  beetle: 'mardikaid',
  spider: 'ämblikke',
  caterpillar: 'röövikuid',
  aphid: 'lehetäisid',
  fish: 'kalu',
  mouse: 'hiiri',
  rabbit: 'jäneseid',
  frog: 'konni',
  snail: 'tigusid',
  squirrel: 'oravaid',
  'roe-deer': 'metskitsi',
  duck: 'parte',
};

/** By what a food is found: where it lies, creeps or jumps up. One that runs comes from the side. */
export const FOUND: Readonly<Partial<Record<Food, readonly ForestThing[]>>> = {
  grass: ['meadow', 'mound', 'stones'],
  leaves: ['aspens', 'birches', 'hazel'],
  twig: ['aspens', 'birches', 'hazel'],
  bark: ['aspens', 'oldtree', 'windthrow'],
  berries: ['berries', 'stump', 'stones'],
  nut: ['hazel', 'stones', 'windthrow'],
  cone: ['spruce', 'windthrow', 'stump'],
  mushroom: ['birches', 'stump', 'windthrow'],
  seeds: ['meadow', 'stones', 'birches'],
  catkins: ['birches', 'hazel', 'aspens'],
  needles: ['spruce', 'mound', 'windthrow'],
  waterweed: ['pond'],
  flower: ['meadow', 'berries', 'mound', 'stones'],
  root: ['meadow', 'mound', 'stump'],
  honey: ['oldtree', 'birches'],
  acorn: ['oldtree', 'mound', 'stump'],
  worm: ['mound', 'meadow', 'stump', 'berries'],
  beetle: ['oldtree', 'stump', 'windthrow', 'meadow'],
  spider: ['windthrow', 'stones', 'hazel'],
  caterpillar: ['hazel', 'birches', 'berries', 'meadow'],
  aphid: ['meadow', 'berries', 'hazel', 'birches'],
  fish: ['pond'],
};
/** Hangs in a tree, so many units over its foot. */
export const HANGS: Readonly<Partial<Record<ForestThing, number>>> = {
  aspens: 46,
  birches: 40,
  hazel: 26,
  spruce: 34,
  oldtree: 30,
};

/** What there is only for a part of the year; the rest is there always. */
const ONLY: Readonly<Partial<Record<Food, readonly Season[]>>> = {
  grass: ['spring', 'summer', 'autumn'],
  leaves: ['spring', 'summer', 'autumn'],
  berries: ['summer', 'autumn'],
  nut: ['autumn'],
  mushroom: ['summer', 'autumn'],
  catkins: ['winter', 'spring'],
  waterweed: ['spring', 'summer', 'autumn'],
  flower: ['spring', 'summer'],
  root: ['spring', 'summer', 'autumn'],
  honey: ['summer', 'autumn'],
  acorn: ['autumn'],
  worm: ['spring', 'summer', 'autumn'],
  beetle: ['spring', 'summer', 'autumn'],
  spider: ['spring', 'summer', 'autumn'],
  caterpillar: ['spring', 'summer', 'autumn'],
  aphid: ['spring', 'summer', 'autumn'],
  frog: ['spring', 'summer', 'autumn'],
  snail: ['spring', 'summer', 'autumn'],
  duck: ['spring', 'summer', 'autumn'],
};
const isIn = (food: Food, season: Season) => ONLY[food]?.includes(season) ?? true;

interface Diet {
  eats: readonly Food[];
  /** In winter; what it has hidden away for it counts too. */
  cold?: readonly Food[];
  never: readonly Food[];
}
const PLANTS: readonly Food[] = [
  'grass',
  'leaves',
  'twig',
  'bark',
  'cone',
  'needles',
  'catkins',
  'waterweed',
  'nut',
  'mushroom',
  'flower',
  'seeds',
];
const WOODY: readonly Food[] = ['cone', 'twig', 'bark', 'needles', 'catkins', 'leaves'];
const MEAT: readonly Food[] = ['fish', 'mouse', 'frog', 'worm', 'rabbit'];

export const DIETS: Readonly<Record<string, Diet>> = {
  mouse: { eats: ['nut', 'seeds'], cold: ['nut', 'seeds'], never: ['fish', 'needles', 'rabbit', 'waterweed'] },
  squirrel: { eats: ['nut', 'berries', 'mushroom'], cold: ['cone'], never: ['fish', 'frog', 'worm', 'grass', 'waterweed', 'rabbit'] },
  rabbit: { eats: ['grass'], cold: ['bark', 'twig'], never: [...MEAT.slice(0, 4), 'beetle', 'spider', 'cone', 'snail'] },
  woodpecker: { eats: ['beetle', 'caterpillar'], cold: ['cone'], never: ['fish', 'mouse', 'grass', 'mushroom', 'waterweed', 'rabbit', 'twig'] },
  fox: { eats: ['mouse', 'berries'], cold: ['mouse', 'rabbit'], never: [...WOODY, 'waterweed'] },
  beaver: { eats: ['grass', 'waterweed'], cold: ['bark'], never: [...MEAT, 'beetle', 'cone', 'snail'] },
  moose: { eats: ['leaves', 'waterweed'], cold: ['twig'], never: [...MEAT, 'beetle', 'spider'] },
  owl: { eats: ['mouse'], cold: ['mouse'], never: PLANTS },
  'flying-squirrel': { eats: ['leaves', 'catkins'], cold: ['catkins'], never: ['fish', 'frog', 'worm', 'mouse', 'waterweed', 'grass', 'rabbit'] },
  lynx: { eats: ['rabbit', 'roe-deer'], cold: ['rabbit', 'roe-deer'], never: [...WOODY, 'nut', 'mushroom', 'seeds', 'waterweed'] },
  frog: { eats: ['beetle', 'spider'], never: ['grass', 'leaves', 'nut', 'cone', 'mushroom', 'flower', 'seeds', 'bark'] },
  hedgehog: { eats: ['worm', 'beetle', 'snail'], never: ['grass', 'leaves', 'cone', 'bark', 'needles', 'twig', 'waterweed'] },
  snail: { eats: ['grass', 'leaves'], never: ['nut', 'cone', 'needles', 'twig'] },
  duck: { eats: ['waterweed', 'seeds'], never: ['mouse', 'cone', 'needles', 'bark', 'twig', 'rabbit'] },
  bat: { eats: ['beetle'], never: ['nut', 'cone', 'grass', 'mushroom', 'mouse', 'leaves', 'bark', 'snail'] },
  bear: { eats: ['berries', 'honey', 'grass'], never: ['cone', 'needles', 'twig'] },
  wolf: { eats: ['rabbit', 'roe-deer'], cold: ['rabbit', 'roe-deer'], never: [...WOODY, 'mushroom', 'nut', 'waterweed'] },
  boar: { eats: ['root', 'beetle', 'acorn'], cold: ['acorn'], never: ['cone', 'catkins', 'squirrel', 'aphid'] },
  'roe-deer': { eats: ['grass'], cold: ['twig'], never: [...MEAT, 'beetle', 'spider', 'cone'] },
  marten: { eats: ['mouse', 'squirrel'], cold: ['mouse', 'squirrel'], never: [...WOODY, 'grass', 'waterweed'] },
  tit: { eats: ['caterpillar', 'beetle', 'spider'], cold: ['seeds'], never: ['fish', 'mouse', 'frog', 'grass', 'mushroom', 'rabbit', 'waterweed', 'twig'] },
  bullfinch: { eats: ['seeds'], cold: ['seeds'], never: ['fish', 'mouse', 'frog', 'worm', 'rabbit', 'needles', 'mushroom', 'bark'] },
  badger: { eats: ['worm', 'berries', 'frog'], never: [...WOODY, 'waterweed'] },
  'raccoon-dog': { eats: ['mouse', 'frog', 'berries'], never: [...WOODY, 'waterweed'] },
  otter: { eats: ['fish', 'frog'], cold: ['fish'], never: PLANTS },
  stoat: { eats: ['mouse'], cold: ['mouse'], never: PLANTS },
  mole: { eats: ['worm'], cold: ['worm'], never: ['berries', 'nut', 'cone', 'grass', 'mushroom', 'leaves', 'twig', 'needles', 'catkins'] },
  'red-deer': { eats: ['grass'], cold: ['twig', 'bark'], never: [...MEAT, 'beetle', 'spider', 'cone'] },
  capercaillie: { eats: ['berries', 'leaves'], cold: ['needles'], never: ['fish', 'mouse', 'frog', 'rabbit', 'nut', 'bark'] },
  raven: { eats: ['mouse', 'beetle'], cold: ['mouse'], never: [...WOODY, 'grass', 'waterweed'] },
  jay: { eats: ['beetle', 'caterpillar', 'acorn'], cold: ['acorn'], never: ['fish', 'grass', 'leaves', 'bark', 'needles', 'twig', 'waterweed'] },
  crane: { eats: ['berries', 'seeds', 'frog'], never: ['cone', 'bark', 'needles', 'twig', 'rabbit'] },
  cuckoo: { eats: ['caterpillar'], never: ['seeds', 'nut', 'cone', 'grass', 'leaves', 'fish', 'mouse', 'bark'] },
  crossbill: { eats: ['cone'], cold: ['cone'], never: ['worm', 'fish', 'frog', 'mouse', 'grass', 'mushroom', 'rabbit', 'bark'] },
  hawk: { eats: ['duck', 'squirrel'], cold: ['squirrel', 'rabbit'], never: PLANTS },
  adder: { eats: ['mouse', 'frog'], never: PLANTS },
  lizard: { eats: ['beetle', 'spider'], never: ['grass', 'leaves', 'nut', 'cone', 'mushroom', 'fish', 'twig', 'bark'] },
  ant: { eats: ['beetle', 'caterpillar'], never: ['nut', 'cone', 'acorn', 'mushroom', 'waterweed', 'root', 'bark'] },
  ladybird: { eats: ['aphid'], never: ['leaves', 'grass', 'cone', 'nut', 'mushroom', 'worm', 'twig', 'bark'] },
  butterfly: { eats: ['flower'], never: ['worm', 'cone', 'nut', 'beetle', 'spider', 'seeds', 'twig', 'bark'] },
}; // prettier-ignore

/** What it eats at this time of the year, and what it leaves. */
export function dietOf(
  id: string,
  month: number,
): { eats: readonly Food[]; never: readonly Food[] } {
  const { eats, cold, never } = DIETS[id]!;
  const season = seasonOf(month);
  return {
    eats: season === 'winter' ? (cold ?? []) : eats.filter((food) => isIn(food, season)),
    never: never.filter((food) => isIn(food, season)),
  };
}

/** All it eats over the year. */
export const allFood = (id: string): readonly Food[] => [
  ...new Set([...DIETS[id]!.eats, ...(DIETS[id]!.cold ?? [])]),
];

export interface Pace {
  /** Portions until it is full, how many are out at once, and how long one stays. */
  portions: number;
  out: number;
  stays: number;
}
export const paceAt = (level: number): Pace => ({
  portions: level < 3 ? 6 : level < 5 ? 7 : 8,
  out: level < 2 ? 3 : level < 4 ? 4 : 5,
  stays: 7600 - level * 700,
});

/** One that is out: by a thing, or running along a lane over the clearing. */
export interface Out {
  key: number;
  food: Food;
  at: { by: ForestThing } | { lane: number; left: boolean };
  until: number;
}
/** The lanes that runners take, as shares of the ground's depth. */
export const LANES = [0.26, 0.5, 0.74] as const;

/** What comes next: right while nothing right is out, else by chance, and nothing where another is. */
export function comes(
  out: readonly Out[],
  diet: { eats: readonly Food[]; never: readonly Food[] },
  { stays }: Pace,
  now: number,
  key: number,
  rng: RngFunction,
  /** Whether two things lie so close on this screen that one food would cover the other. */
  close: (a: ForestThing, b: ForestThing) => boolean = (a, b) => a === b,
): Out | null {
  const isRight = ({ food }: Out) => diet.eats.includes(food);
  const right = out.filter(isRight).length;
  const first = right === 0 || (right < 2 && rng() < 0.35) ? diet.eats : diet.never;
  const pick = <T>(some: readonly T[]): T | undefined => some[Math.floor(rng() * some.length)];
  const taken = out.flatMap(({ at }) => ('by' in at ? [at.by] : []));
  const isOpen = (thing: ForestThing) => !taken.some((one) => close(one, thing));
  const lanes = LANES.filter((lane) => !out.some(({ at }) => 'lane' in at && at.lane === lane));
  const free = (food: Food) => (runs(food) ? lanes.length > 0 : FOUND[food]!.some(isOpen));
  // Something else than what is out already, while there is anything else.
  const some = first.filter(free);
  const other = some.filter((food) => !out.some((one) => one.food === food));
  const food = pick(other.length > 0 ? other : some);
  if (!food) return null;
  return {
    key,
    food,
    at: runs(food)
      ? { lane: pick(lanes)!, left: rng() < 0.5 }
      : { by: pick(FOUND[food]!.filter(isOpen))! },
    until: now + stays,
  };
}

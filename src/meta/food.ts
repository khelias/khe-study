/**
 * What a child brings from the games for the animals of its camp. Three things lie there at most, each of them eaten by
 * somebody who is there, and nobody is hungry or sad when the child does not come. Who eats what is said once, in Oma
 * mets (`DIETS`); here nobody is food, as they all live together.
 */
import { DIETS, FOODS, runs, type Food } from '../games/ownForest/foods';
import { shuffle } from '../engine/rng';
import type { RngFunction } from '../types/game';
import { animalsIn, type CampAnimal, type CampPlace, type Camps } from './camps';
import { guestsIn, type Guest, type Guests } from './guests';

export type Diner = CampAnimal | 'squirrel' | Guest;
export type Meal = readonly Food[];
export const NO_FOOD: Meal = [];
export const MOST_FOOD = 3;

/** What Oma mets leaves out, since it teaches what they live on; the sources are those of their pages there. */
const ALSO: Readonly<Partial<Record<Diner, readonly Food[]>>> = {
  fox: ['beetle'],
  owl: ['beetle'],
};

const dietOf = (who: Diner) => {
  const id = who === 'hare' ? 'rabbit' : who;
  return id in DIETS ? DIETS[id as keyof typeof DIETS] : undefined;
};

export function eatenBy(who: Diner): Meal {
  const { eats = [], cold = [] } = dietOf(who) ?? {};
  return [...new Set([...eats, ...cold, ...(ALSO[who] ?? [])])].filter((food) => !runs(food));
}

/** `never` is what it surely leaves alone; of the rest nothing is said, so that nothing untrue is. */
export type Answer = 'eats' | 'never' | 'later';
export function answerOf(who: Diner, food: Food): Answer {
  if (eatenBy(who).includes(food)) return 'eats';
  return dietOf(who)?.never.includes(food) ? 'never' : 'later';
}

export const dinersIn = (camps: Camps, guests: Guests, place: CampPlace): readonly Diner[] => [
  'squirrel',
  ...animalsIn(camps, place),
  ...guestsIn(guests, place),
];

/** What of it somebody there eats; the rest was brought to a camp the child has left. */
export const lyingFor = (food: Meal, diners: readonly Diner[]): Meal =>
  food.filter((one) => diners.some((who) => eatenBy(who).includes(one)));

/** Up to three things lie there again, for as many different animals as there are. */
export function bringFood(food: Meal, diners: readonly Diner[], rng: RngFunction): Meal {
  const all = [...lyingFor(food, diners)];
  const asked = shuffle([...diners], rng);
  for (let round = 0; round < MOST_FOOD; round++) {
    for (const who of asked) {
      if (all.length >= MOST_FOOD) return all;
      const has = eatenBy(who).filter((one) => all.includes(one)).length;
      const next = shuffle([...eatenBy(who)], rng).find((one) => !all.includes(one));
      if (next && has <= round) all.push(next);
    }
  }
  return all;
}

export const eatUp = (food: Meal, eaten: Food): Meal =>
  food.includes(eaten) ? food.filter((one) => one !== eaten) : food;

export interface Ask {
  who: Diner;
  /** What it would like, of what there is. */
  food: Food;
}

/**
 * Who asks for something next: one that has not eaten yet before one that has, and first the one with the least to
 * choose from, so that nobody else has eaten all it could. It would like what fewest of the others eat.
 */
export function askerOf(
  food: Meal,
  diners: readonly Diner[],
  fed: readonly Diner[] = [],
): Ask | null {
  const wants = (who: Diner) => food.filter((one) => eatenBy(who).includes(one));
  const [who] = diners
    .filter((one) => wants(one).length > 0)
    .sort(
      (a, b) =>
        Number(fed.includes(a)) - Number(fed.includes(b)) || wants(a).length - wants(b).length,
    );
  if (!who) return null;
  const eaters = (one: Food) => diners.filter((other) => eatenBy(other).includes(one)).length;
  const [first] = wants(who).sort((a, b) => eaters(a) - eaters(b));
  return first ? { who, food: first } : null;
}

/** Stored food as whole; what is malformed is dropped. */
export const normalizeFood = (value: unknown): Meal =>
  Array.isArray(value)
    ? [...new Set(value)]
        .filter((one): one is Food => FOODS.includes(one as Food) && !runs(one as Food))
        .slice(0, MOST_FOOD)
    : NO_FOOD;

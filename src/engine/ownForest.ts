/**
 * Oma mets: what stands in the learner's patch of forest, who lives there, and what the next guest
 * asks. An animal moves in when its own home and its own food are there; one that is eaten has to
 * live there first. Pure and without words; the pack holds the facts and the words.
 */
import type { RngFunction } from '../types/game';
import { isRecord } from '../utils/isRecord';
import { leastMet, nothingMet, type Rested } from './rested';
import { getRandom, shuffle } from './rng';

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
] as const;
export type ForestAnimal = (typeof FOREST_ANIMALS)[number];

/** The woodpecker's hollow is no thing the child puts there: it is ready the day after its maker came. */
export type ForestHome = ForestThing | 'hollow';
export type ForestFood = ForestThing | ForestAnimal;

/** What is known of an animal. Of a list the first is asked for, and the others would be right too. */
export interface AnimalFacts {
  id: ForestAnimal;
  homes: readonly ForestHome[];
  /** What it eats, and what instead while there is snow. */
  food: { warm: readonly ForestFood[]; cold?: readonly ForestFood[] };
  /** The first and the last month it is about; without them it is about all year. */
  awake?: readonly [from: number, to: number];
  /** It sleeps the winter through in Estonia, where it lives; else it only stays away or keeps still. */
  sleepsWinter?: boolean;
  hours: 'day' | 'night' | 'any';
  /** Whether it leaves tracks on the ground that tell it, and another sign. */
  track: boolean;
  sign: boolean;
  /** Whose tracks are easily taken for its own. */
  alike: readonly ForestAnimal[];
}
export type ForestFacts = Readonly<Record<ForestAnimal, AnimalFacts>>;

export type GuestStep = 'sign' | 'home' | 'food';
export interface Guest {
  id: ForestAnimal;
  step: GuestStep;
}

export interface Forest {
  things: readonly ForestThing[];
  /** Who lives there, and the learner's day it moved in. */
  homes: Readonly<Partial<Record<ForestAnimal, string>>>;
  /** Whoever waits; the last one is asked about, and the one before it eats it. */
  guests: readonly Guest[];
}

export const EMPTY_FOREST: Forest = { things: [], homes: {}, guests: [] };

/** The learner's day, month from 1 to 12 and hour. */
export interface ForestTime {
  day: string;
  month: number;
  hour: number;
}

/** How a sign is told: as a track, as another sign, or in words. */
export type Clue = 'track' | 'sign' | 'riddle';
export type ForestOption = ForestHome | ForestFood;
interface Asked {
  animal: ForestAnimal;
  right: ForestOption;
  options: readonly ForestOption[];
  /** It is whoever waits that is asked about, so a right answer changes the forest. */
  guest: boolean;
}
export type ForestTask =
  (Asked & { kind: 'sign'; clue: Clue }) | (Asked & { kind: 'home' | 'food' | 'awake' | 'winter' });

/** Right answers in a round. */
export const FOREST_TASKS = 5;
/** Animals that move in on one day, and on the forest's first. */
const A_DAY = 2;
const FIRST_DAY = 3;

/** Levels from which something more is asked. */
export const FOREST_FROM = {
  more: 3,
  words: 5,
  role: 7,
  signs: 9,
  awake: 11,
  riddle: 13,
  winter: 15,
} as const;

/** How the need is told: its picture, in words, or only what it is for. */
export type Telling = 'picture' | 'words' | 'role';
export const tellingAt = (level: number): Telling =>
  level < FOREST_FROM.words ? 'picture' : level < FOREST_FROM.role ? 'words' : 'role';

const optionsAt = (level: number) => (level < FOREST_FROM.more ? 3 : 4);

// --- the time

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
const SEASONS: readonly Season[] = ['winter', 'spring', 'summer', 'autumn'];
/** Winter is December to February. */
export const seasonOf = (month: number): Season => SEASONS[Math.floor((month % 12) / 3)]!;

/** Whether the food of the snowy half of the year is asked for. */
export const isCold = (month: number): boolean => month <= 3 || month >= 11;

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
export const isNight = ({ month, hour }: Pick<ForestTime, 'month' | 'hour'>): boolean => {
  const [rise, set] = SUN[month - 1]!;
  return hour < rise || hour >= set;
};

/** It is about in this month: neither asleep for the winter nor gone. */
export const isAbout = ({ awake }: AnimalFacts, month: number): boolean =>
  !awake || (month >= awake[0] && month <= awake[1]);

/** It is up now. */
export const isUp = (facts: AnimalFacts, time: Pick<ForestTime, 'month' | 'hour'>): boolean =>
  isAbout(facts, time.month) &&
  (facts.hours === 'any' || (facts.hours === 'night') === isNight(time));

export const isAnimal = (one: string): one is ForestAnimal =>
  (FOREST_ANIMALS as readonly string[]).includes(one);
export const isThing = (one: string): one is ForestThing =>
  (FOREST_THINGS as readonly string[]).includes(one);

/** What it eats in this month: the first of it that can be had then. */
const foodOf = ({ food }: AnimalFacts, month: number, facts: ForestFacts): ForestFood =>
  ((isCold(month) && food.cold) || food.warm).find(
    (one) => !isAnimal(one) || isAbout(facts[one], month),
  )!;

// --- the forest

export const livesHere = ({ homes }: Forest, animal: ForestAnimal): boolean =>
  homes[animal] !== undefined;

/** What the animal makes is ready the day after it came; a day still to come is a clock set back. */
export const isMade = ({ homes }: Forest, by: ForestAnimal, { day }: ForestTime): boolean =>
  homes[by] !== undefined && homes[by] !== day;
export const hasHollow = (forest: Forest, time: ForestTime): boolean =>
  isMade(forest, 'woodpecker', time);

/** Whether another may move in today. */
export function mayMoveIn({ homes }: Forest, { day }: ForestTime): boolean {
  const days = Object.values(homes);
  const today = days.filter((one) => one === day).length;
  return today < (today === days.length ? FIRST_DAY : A_DAY);
}

/** All it needs can be had this month, by itself or once what it eats has moved in. */
function canCome(
  forest: Forest,
  animal: ForestAnimal,
  time: ForestTime,
  facts: ForestFacts,
): boolean {
  const own = facts[animal];
  if (livesHere(forest, animal) || !isAbout(own, time.month)) return false;
  if (own.homes[0] === 'hollow' && !hasHollow(forest, time)) return false;
  const food = foodOf(own, time.month, facts);
  return !isAnimal(food) || livesHere(forest, food) || canCome(forest, food, time, facts);
}

/** Those who could come next. */
export const comers = (forest: Forest, time: ForestTime, facts: ForestFacts): ForestAnimal[] =>
  FOREST_ANIMALS.filter((animal) => canCome(forest, animal, time, facts));

/** What there is to come back for: the hollow, or someone, tomorrow or only when winter is over. */
export function aheadOf(
  forest: Forest,
  time: ForestTime,
  facts: ForestFacts,
): 'hollow' | 'someone' | 'spring' | 'nobody' | null {
  if (FOREST_ANIMALS.every((animal) => livesHere(forest, animal))) return 'nobody';
  if (forest.homes.woodpecker === time.day) return 'hollow';
  if (mayMoveIn(forest, time)) return null;
  // By tomorrow all that was made today is ready.
  return comers(forest, { ...time, day: 'tomorrow' }, facts).length > 0 ? 'someone' : 'spring';
}

/**
 * The forest with the guest who is asked about now as its last one, or without guests when nobody can
 * come today. One who waited can have fallen asleep for the winter meanwhile, and goes.
 */
export function withGuest(
  forest: Forest,
  time: ForestTime,
  facts: ForestFacts,
  rng: RngFunction,
): Forest {
  if (!mayMoveIn(forest, time)) return forest;
  const waiting = forest.guests.filter(({ id }) => canCome(forest, id, time, facts));
  const last = waiting[waiting.length - 1];
  if (!last) {
    const able = comers(forest, time, facts);
    if (able.length === 0) return { ...forest, guests: [] };
    return { ...forest, guests: [{ id: getRandom(able, rng)!, step: 'sign' }] };
  }
  const food = foodOf(facts[last.id], time.month, facts);
  if (last.step === 'food' && isAnimal(food) && !livesHere(forest, food))
    return { ...forest, guests: [...waiting, { id: food, step: 'sign' }] };
  return waiting.length === forest.guests.length ? forest : { ...forest, guests: waiting };
}

// --- the tasks

interface Deal {
  time: ForestTime;
  facts: ForestFacts;
  level: number;
  rng: RngFunction;
}

const others = <T>(pool: readonly T[], not: readonly T[], count: number, rng: RngFunction): T[] =>
  shuffle(
    pool.filter((one) => !not.includes(one)),
    rng,
  ).slice(0, count);

function signTask(animal: ForestAnimal, guest: boolean, { facts, level, rng }: Deal): ForestTask {
  const { track, sign, alike } = facts[animal];
  const count = optionsAt(level) - 1;
  const clues: Clue[] = [
    ...(track ? (['track'] as const) : []),
    ...(sign && (!track || level >= FOREST_FROM.signs) ? (['sign'] as const) : []),
    ...(level >= FOREST_FROM.riddle ? (['riddle'] as const) : []),
  ];
  // Whose tracks look the same is left out at first, and then one of them always comes.
  const near = level < FOREST_FROM.more ? [] : others(alike, [animal], 1, rng);
  const far = others(FOREST_ANIMALS, [animal, ...alike], count - near.length, rng);
  return {
    kind: 'sign',
    animal,
    right: animal,
    clue: getRandom(clues, rng)!,
    options: shuffle([animal, ...near, ...far], rng),
    guest,
  };
}

const eats = ({ food }: AnimalFacts): readonly ForestFood[] => [...food.warm, ...(food.cold ?? [])];
/** The animals that some other eats. */
const eaten = (facts: ForestFacts): ForestAnimal[] =>
  FOREST_ANIMALS.filter((one) => FOREST_ANIMALS.some((by) => eats(facts[by]).includes(one)));

function needTask(
  kind: 'home' | 'food',
  animal: ForestAnimal,
  guest: boolean,
  { time, facts, level, rng }: Deal,
): ForestTask {
  const own = facts[animal];
  const right = kind === 'home' ? own.homes[0]! : foodOf(own, time.month, facts);
  const pool: readonly ForestOption[] =
    kind === 'home' ? FOREST_THINGS : [...FOREST_THINGS, ...eaten(facts)];
  // What it eats in the other half of the year would be half right.
  const near: readonly ForestOption[] = kind === 'home' ? own.homes : eats(own);
  return {
    kind,
    animal,
    right,
    options: shuffle([right, ...others(pool, [...near, animal], optionsAt(level) - 1, rng)], rng),
    guest,
  };
}

/** Who is up now, or who sleeps the winter through: one is, and the others are not. */
function whoTask(kind: 'awake' | 'winter', { time, facts, level, rng }: Deal): ForestTask | null {
  const is = (animal: ForestAnimal) =>
    kind === 'awake' ? isUp(facts[animal], time) : facts[animal].sleepsWinter === true;
  const asked = FOREST_ANIMALS.filter(
    (one) => kind === 'winter' || (facts[one].hours !== 'any' && isAbout(facts[one], time.month)),
  );
  const right = asked.filter(is);
  // One that only stays away in winter is no wrong answer to who sleeps.
  const wrong = asked.filter((one) => !is(one) && (kind === 'awake' || !facts[one].awake));
  if (right.length === 0 || wrong.length < 2) return null;
  const animal = getRandom(right, rng)!;
  return {
    kind,
    animal,
    right: animal,
    options: shuffle([animal, ...others(wrong, [], optionsAt(level) - 1, rng)], rng),
    guest: false,
  };
}

/** What a task asks, by the name the learner's memory keeps. */
export const askedBy = ({ kind, animal }: ForestTask): string => `${kind} ${animal}`;

const kindsAt = (level: number): ForestTask['kind'][] => [
  'sign',
  'home',
  'food',
  ...(level >= FOREST_FROM.awake ? (['awake'] as const) : []),
  ...(level >= FOREST_FROM.winter ? (['winter'] as const) : []),
];

/** All that a level may ask, by those names. */
export const everythingAsked = (level: number): string[] =>
  kindsAt(level).flatMap((kind) => FOREST_ANIMALS.map((animal) => `${kind} ${animal}`));

function anyTask(deal: Deal): ForestTask {
  const { level, rng, facts, time } = deal;
  const kind = getRandom(kindsAt(level), rng)!;
  if (kind === 'awake' || kind === 'winter') {
    const task = whoTask(kind, deal);
    if (task) return task;
  }
  // Tracks and food are those of this month, so only of who is about in it.
  const about = FOREST_ANIMALS.filter((one) => isAbout(facts[one], time.month));
  if (kind === 'home') return needTask('home', getRandom(FOREST_ANIMALS, rng)!, false, deal);
  const animal = getRandom(about, rng)!;
  return kind === 'food' ? needTask('food', animal, false, deal) : signTask(animal, false, deal);
}

/** What is asked next in the forest as it is, which `withGuest` has made ready. */
export function nextForestTask(
  forest: Forest,
  deal: Deal,
  rested: Rested = nothingMet(),
): ForestTask {
  const guest = mayMoveIn(forest, deal.time) ? asking(forest) : undefined;
  if (!guest)
    return leastMet(
      () => anyTask(deal),
      (one) => [askedBy(one)],
      rested,
    );
  return guest.step === 'sign'
    ? signTask(guest.id, true, deal)
    : needTask(guest.step, guest.id, true, deal);
}

const asking = ({ guests }: Forest): Guest | undefined => guests[guests.length - 1];

const isGuests = (forest: Forest, { guest, animal, kind }: ForestTask): boolean => {
  const now = asking(forest);
  return guest && now?.id === animal && now.step === kind;
};

/** Whether a task dealt before is still right: a guest is at its step, and the sun has not changed who is up. */
export function stillAsked(
  forest: Forest,
  task: ForestTask,
  time: ForestTime,
  facts: ForestFacts,
): boolean {
  if (task.kind === 'awake')
    return task.options.every(
      (one) => isAnimal(one) && isUp(facts[one], time) === (one === task.right),
    );
  return !task.guest || isGuests(forest, task);
}

/** What a right answer brings: a thing that was not there, and whoever moves in. */
export interface ForestChange {
  forest: Forest;
  thing?: ForestThing;
  movesIn?: ForestAnimal;
}

export function answerIn(forest: Forest, task: ForestTask, { day }: ForestTime): ForestChange {
  const guest = asking(forest);
  if (!guest || !isGuests(forest, task)) return { forest };
  const before = forest.guests.slice(0, -1);
  if (task.kind === 'sign')
    return { forest: { ...forest, guests: [...before, { id: guest.id, step: 'home' }] } };
  const thing = isThing(task.right) && !forest.things.includes(task.right) ? task.right : undefined;
  const things = thing ? [...forest.things, thing] : forest.things;
  if (task.kind === 'home')
    return {
      forest: { ...forest, things, guests: [...before, { id: guest.id, step: 'food' }] },
      thing,
    };
  return {
    forest: { things, homes: { ...forest.homes, [guest.id]: day }, guests: before },
    thing,
    movesIn: guest.id,
  };
}

const STEPS: readonly unknown[] = ['sign', 'home', 'food'];

/** A stored forest as a whole one: what is malformed or unknown is left out. */
export function normalizeForest(value: unknown): Forest {
  if (!isRecord(value)) return EMPTY_FOREST;
  const { things, homes, guests } = value;
  return {
    things: FOREST_THINGS.filter((one) => Array.isArray(things) && things.includes(one)),
    homes: Object.fromEntries(
      Object.entries(isRecord(homes) ? homes : {}).filter(
        ([id, day]) => isAnimal(id) && typeof day === 'string',
      ),
    ),
    guests: (Array.isArray(guests) ? guests : [])
      .filter(isRecord)
      .flatMap(({ id, step }) =>
        typeof id === 'string' && isAnimal(id) && STEPS.includes(step)
          ? [{ id, step: step as GuestStep }]
          : [],
      ),
  };
}

/**
 * The child's camps along the river (ADR 0005 point 6): after every finished set of three games the
 * child picks one thing for the camp, animals move in, and a full camp sends the raft on to the next
 * place. Pure rules; the store applies them to the active learner.
 */

import { createRng, seedOf, shuffle } from '../engine/rng';
import { isRecord } from '../utils/isRecord';
import { nonNegative, stringIds } from './learnerMeta';

/** Each place's small things and the big one that comes last, by itself; the names are the pictures'. */
export const CAMPS = {
  summer: {
    small: ['seats', 'flowers', 'lights', 'telescope', 'picnic', 'swing', 'boat'],
    big: 'treehouse',
  },
  autumn: {
    small: ['kettle', 'pumpkins', 'bunting', 'scarecrow', 'barrow', 'leaf-pile', 'fishing'],
    big: 'windmill',
  },
  winter: {
    small: ['cocoa', 'lanterns', 'fir', 'snowman', 'sledge', 'igloo', 'ice-hole'],
    big: 'ice-slide',
  },
  sea: {
    small: ['treasure', 'sandcastle', 'hut', 'parasol', 'beach-ball', 'boards', 'boat'],
    big: 'lighthouse',
  },
} as const;

export type CampPlace = keyof typeof CAMPS;
export type CampThing =
  (typeof CAMPS)[CampPlace]['small'][number] | (typeof CAMPS)[CampPlace]['big'];

/** In the order the river passes them. */
export const CAMP_PLACES = Object.keys(CAMPS) as CampPlace[];

/** Who moves in, one with each of the first things. */
export const CAMP_ANIMALS = ['bear', 'hare', 'hedgehog', 'owl', 'fox', 'frog'] as const;
export type CampAnimal = (typeof CAMP_ANIMALS)[number];

/** How many things the child chooses between. */
const CHOICES = 3;
/** What a finished set brings once every camp is full. */
export const FULL_CAMPS_STARS = 5;

export interface Camps {
  /** What the child has put in each camp, in the order it was picked. */
  things: Record<CampPlace, CampThing[]>;
  /** Sets finished whose thing is not picked yet. */
  owed: number;
  /** Sets finished in all. */
  sets: number;
  /** The place the child was last seen to sail to, counted from the first. */
  at: number;
  /** The games of the finished sets, each once, the latest last. */
  recent: string[];
}

export const createCamps = (): Camps => ({
  things: { summer: [], autumn: [], winter: [], sea: [] },
  owed: 0,
  sets: 0,
  at: 0,
  recent: [],
});

const thingsOf = (place: CampPlace): readonly CampThing[] => [
  ...CAMPS[place].small,
  CAMPS[place].big,
];

export const isFull = (camps: Camps, place: CampPlace): boolean =>
  camps.things[place].length >= thingsOf(place).length;

/** The camp being built, or null when all are full. */
const openPlace = (camps: Camps): CampPlace | null =>
  CAMP_PLACES.find((place) => !isFull(camps, place)) ?? null;

/** Where the child is: the camp home shows. */
export const placeOf = (camps: Camps): CampPlace => CAMP_PLACES[camps.at]!;

/** The raft comes to every place but the first. */
export type Landing = Exclude<CampPlace, 'summer'>;

/** The place the raft can sail on to, once the camp the child is at is full; null when there is none. */
export function sailsTo(camps: Camps): Landing | null {
  const open = openPlace(camps);
  return open === null || open === 'summer' || open === placeOf(camps) ? null : open;
}

export const sailOn = (camps: Camps): Camps => {
  const to = sailsTo(camps);
  return to === null ? camps : { ...camps, at: CAMP_PLACES.indexOf(to) };
};

/**
 * What the child may pick from now: up to three things not there yet, the same ones until it picks, and
 * the big one by itself when it is the last. Nothing while no pick is owed or the raft has yet to sail.
 */
export function campOffer(camps: Camps, learnerId: string): readonly CampThing[] {
  const place = openPlace(camps);
  if (camps.owed < 1 || place === null || place !== placeOf(camps)) return [];
  const { small, big } = CAMPS[place];
  const left = shuffle<CampThing>([...small], createRng(seedOf(`${learnerId}:${place}`))).filter(
    (thing) => !camps.things[place].includes(thing),
  );
  return left.length > 0 ? left.slice(0, CHOICES) : [big];
}

/** The camps with a picked thing in its place, or null when it was not on offer. */
export function pickThing(camps: Camps, learnerId: string, thing: CampThing): Camps | null {
  if (!campOffer(camps, learnerId).includes(thing)) return null;
  const place = placeOf(camps);
  return {
    ...camps,
    owed: camps.owed - 1,
    things: { ...camps.things, [place]: [...camps.things[place], thing] },
  };
}

/** Who lives in a camp by now. */
export const animalsIn = (camps: Camps, place: CampPlace): readonly CampAnimal[] =>
  CAMP_ANIMALS.slice(0, camps.things[place].length);

const roomLeft = (camps: Camps): number =>
  CAMP_PLACES.reduce((sum, place) => sum + thingsOf(place).length - camps.things[place].length, 0);

/** Nothing is in any camp yet: the child is here for the first time. */
export const isBare = (camps: Camps): boolean =>
  CAMP_PLACES.every((place) => camps.things[place].length === 0);

/** Whether the next finished set still brings a thing to pick. */
export const roomForPick = (camps: Camps): boolean => camps.owed < roomLeft(camps);

/** The camps after a finished set of games: a pick is owed, or, when there is no room for it, stars. */
export function afterSet(
  camps: Camps,
  games: readonly string[],
): { camps: Camps; brings: 'pick' | 'stars' } {
  const picks = roomForPick(camps);
  return {
    camps: {
      ...camps,
      sets: camps.sets + 1,
      owed: camps.owed + (picks ? 1 : 0),
      recent: [...camps.recent.filter((id) => !games.includes(id)), ...games],
    },
    brings: picks ? 'pick' : 'stars',
  };
}

/** Stickers of the time before the camps, as picks: one for three, and the first big thing is still earned. */
export const campsFromStickers = (stickers: number): Camps => ({
  ...createCamps(),
  owed: Math.min(CAMPS.summer.small.length, Math.floor(stickers / 3)),
});

const whole = (value: unknown): number => Math.floor(nonNegative(value));

/** Stored camps as whole ones: what is missing or malformed starts empty. */
export function normalizeCamps(value: unknown): Camps {
  const raw = isRecord(value) ? value : {};
  const stored = isRecord(raw.things) ? raw.things : {};
  const things = createCamps().things;
  for (const place of CAMP_PLACES) {
    const kept = stored[place];
    if (!Array.isArray(kept)) continue;
    things[place] = [...new Set(kept)].filter((thing): thing is CampThing =>
      thingsOf(place).includes(thing as CampThing),
    );
  }
  const camps: Camps = {
    things,
    owed: 0,
    sets: whole(raw.sets),
    at: 0,
    recent: stringIds(raw.recent),
  };
  const open = openPlace(camps);
  const last = open === null ? CAMP_PLACES.length - 1 : CAMP_PLACES.indexOf(open);
  // The child is at the open camp, or at the full one before it until the raft has sailed.
  const at = whole(raw.at) < last ? last - 1 : last;
  return { ...camps, at, owed: Math.min(whole(raw.owed), roomLeft(camps)) };
}

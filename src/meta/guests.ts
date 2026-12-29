/**
 * Who comes to visit once all four camps are full (ADR 0005 point 6): after every finished set the child
 * asks one of three animals over, five to a camp, the sea first, where the raft ended. Beside `camps`,
 * whose owed picks are cut to the room left there. Pure rules; the store applies them.
 */
import { createRng, seedOf, shuffle } from '../engine/rng';
import { isRecord } from '../utils/isRecord';
import {
  CHOICES,
  openPlace,
  placeOf,
  roomForPick,
  whole,
  type CampPlace,
  type Camps,
} from './camps';

export const GUESTS = [
  'moose',
  'lynx',
  'badger',
  'roe-deer',
  'mole',
  'boar',
  'beaver',
  'marten',
  'otter',
  'raccoon-dog',
  'red-deer',
  'stoat',
  'wolf',
  'capercaillie',
  'woodpecker',
  'raven',
  'jay',
  'duck',
  'rooster',
  'mouse',
] as const;
export type Guest = (typeof GUESTS)[number];

export interface Guests {
  /** Who has come, in that order. */
  here: readonly Guest[];
  /** Sets finished whose guest is not asked yet. */
  owed: number;
}
export const NO_GUESTS: Guests = { here: [], owed: 0 };

/** In the order the camps fill. */
const VISITED: readonly CampPlace[] = ['sea', 'summer', 'autumn', 'winter'];
export const GUESTS_A_CAMP = GUESTS.length / VISITED.length;

const allFull = (camps: Camps): boolean => openPlace(camps) === null;

/** Who visits a camp, in the order they came. */
export const guestsIn = ({ here }: Guests, place: CampPlace): readonly Guest[] => {
  const from = VISITED.indexOf(place) * GUESTS_A_CAMP;
  return here.slice(from, from + GUESTS_A_CAMP);
};

/** The camp home shows: the one being built, then the one whose guests come. */
export function campNow(camps: Camps, { here, owed }: Guests): CampPlace {
  if (!allFull(camps)) return placeOf(camps);
  // One that has just got its last guest stays until the next one is to be asked.
  const last = owed > 0 && here.length < GUESTS.length ? here.length : here.length - 1;
  return VISITED[Math.floor(Math.max(0, last) / GUESTS_A_CAMP)]!;
}

/** Whom the child may ask now, the same ones until it does; nobody while a camp has room for things. */
export function guestOffer(camps: Camps, guests: Guests, learnerId: string): readonly Guest[] {
  if (guests.owed < 1 || !allFull(camps)) return [];
  return shuffle<Guest>([...GUESTS], createRng(seedOf(`${learnerId}:guests`)))
    .filter((guest) => !guests.here.includes(guest))
    .slice(0, CHOICES);
}

/** The guests with one more, or null when it was not on offer. */
export const askOver = (
  camps: Camps,
  guests: Guests,
  learnerId: string,
  guest: Guest,
): Guests | null =>
  guestOffer(camps, guests, learnerId).includes(guest)
    ? { here: [...guests.here, guest], owed: guests.owed - 1 }
    : null;

/** What a finished set brings: a thing for a camp, a guest to ask, or stars. */
export type SetBrings = 'pick' | 'guest' | 'stars';
export const nextBrings = (camps: Camps, { here, owed }: Guests): SetBrings =>
  roomForPick(camps) ? 'pick' : here.length + owed < GUESTS.length ? 'guest' : 'stars';

/** Stored guests as whole ones: what is missing or malformed starts empty. */
export function normalizeGuests(value: unknown): Guests {
  if (!isRecord(value)) return NO_GUESTS;
  const here = Array.isArray(value.here)
    ? [...new Set(value.here)].filter((one): one is Guest => GUESTS.includes(one as Guest))
    : [];
  const owed = Math.min(whole(value.owed), GUESTS.length - here.length);
  return { here, owed };
}

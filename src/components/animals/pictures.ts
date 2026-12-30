/** The animals and things that games share, drawn by `art/animals.py`; a unit is the oak's. */
import { byName } from '../world/pictureSet';
import places from './art/places.json';

export type AnimalName = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.{webp,avif}', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const isDrawn = (name: string): name is AnimalName => name in places;
const drawn = (name: string): AnimalName | null => (isDrawn(name) ? name : null);
export type Way = 'left' | 'right';
const looks = (way: Way) => (way === 'right' ? '-right' : '');
/** What it goes by that way; null for one without steps of its own. */
export const goingOf = (name: string, way: Way) => drawn(`${name}-walk${looks(way)}`);
/** It in the air on its way there; null for one that is not drawn so. */
export const flyingOf = (name: string, way: Way) => drawn(`${name}-fly${looks(way)}`);
/** It at its food, on the side it looks to at rest; null for one that is not drawn so. */
export const eatingOf = (name: string) => drawn(`${name}-eat`);
/** That picture's address, or nothing. */
export const eatingUrl = (name: string): string => {
  const eats = eatingOf(name);
  return eats ? animalUrl(eats) : '';
};
/** The pictures of one that comes and stays. */
export const waysOf = (name: string): string[] =>
  [facingOf(name, 'left'), goingOf(name, 'left'), goingOf(name, 'right')].flatMap((one) =>
    one ? [animalUrl(one)] : [],
  );
/** It standing and looking that way; null when it is not drawn so. */
export const facingOf = (name: string, way: Way) => drawn(name + looks(way));
export const animalUrl = (name: AnimalName): string => URLS[name] ?? '';
export const animalBox = (name: AnimalName): readonly number[] => places[name];

/** The two of `Squirrel`. */
export const SQUIRREL_URLS = (['squirrel', 'squirrel-oops'] as const).map(animalUrl);

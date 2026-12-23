/** The animals and things three games share, drawn by `art/animals.py`; a unit is the oak's. */
import { byName } from '../world/pictureSet';
import places from './art/places.json';

export type AnimalName = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const animalUrl = (name: AnimalName): string => URLS[name] ?? '';
export const animalBox = (name: AnimalName): readonly number[] => places[name];

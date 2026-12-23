/** The railway's pictures, drawn by `art/railway.py`; a unit is the oak's. */
import { animalUrl } from '../../components/animals/pictures';
import { byName, pictureSet } from '../../components/world/pictureSet';
import { SINGERS } from '../../engine/songTrain';
import places from './art/places.json';
import type { Loop } from './layout';

export type CarName = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const pictureUrl = (name: CarName | Loop): string => URLS[name] ?? '';
export const carBox = (name: CarName): readonly number[] => places[name];

export const RAILWAY = pictureSet([
  ...Object.values(URLS),
  ...SINGERS.flatMap((who) => [animalUrl(who), animalUrl(`${who}-right`)]),
  animalUrl('heap'),
  animalUrl('leaf'),
  animalUrl('magpie-1'),
  animalUrl('magpie-2'),
]);

/** The catching squirrel, the leaves and the chestnut, drawn by `art/fall.py`; the oak's own from its set. */
import { animalUrl } from '../../components/animals/pictures';
import { CLEARING, pieceUrl as oakUrl } from '../../components/oak/pictures';
import { byName, pictureSet } from '../../components/world/pictureSet';
import places from './art/places.json';

export type FallPiece = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const LEAVES = ['leaf-gold', 'leaf-orange', 'leaf-red', 'leaf-green'] as const;

export const pieceUrl = (name: FallPiece): string => URLS[name] ?? '';
export const pieceBox = (name: FallPiece): readonly number[] => places[name];

export const FALL_PICTURES = pictureSet([
  ...Object.values(URLS),
  CLEARING.url,
  oakUrl('leaves'),
  oakUrl('trunk'),
  animalUrl('magpie-1'),
  animalUrl('magpie-2'),
  animalUrl('leaf'),
]);

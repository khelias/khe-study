/** The lake's pictures, drawn by `art/ships.py` at 66 units to a square. */
import { SQUIRREL_URLS } from '../../components/animals/pictures';
import { byName, pictureSet } from '../../components/world/pictureSet';
import places from './art/places.json';

export type PieceName = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const LAKE = { url: URLS['lake'] ?? '', width: 1700, height: 1300 };

export const SHIPS = pictureSet('battlelearn', [...Object.values(URLS), ...SQUIRREL_URLS]);

export const pieceBox = (name: PieceName): readonly number[] => places[name];

export const pieceUrl = (name: PieceName): string => URLS[name] ?? '';

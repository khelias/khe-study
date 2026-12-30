/** The pictures of the squirrel's oak, drawn by `art/oak.py` at 60 units to a letter block. */
import { SQUIRREL_URLS } from '../animals/pictures';
import { byName, pictureSet } from '../world/pictureSet';
import places from './art/places.json';

export type PieceName = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

/** The clearing behind everything, the point of it where the log lies, and the far edge of its grass. */
export const CLEARING = {
  url: URLS['clearing'] ?? '',
  width: 1700,
  height: 1400,
  log: { x: 850, y: 860 },
  edge: 665,
};

export const OAK = pictureSet(
  ['word_builder', 'syllable_builder', 'letter_match'],
  [...Object.values(URLS), ...SQUIRREL_URLS],
);

export const pieceBox = (name: PieceName): readonly number[] => places[name];

export const pieceUrl = (name: PieceName): string => URLS[name] ?? '';

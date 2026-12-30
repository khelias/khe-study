/** The meadow's and the snake's pictures, drawn by `art/snake.py`; a unit is the oak's. */
import { animalUrl } from '../../components/animals/pictures';
import { byName, pictureSet } from '../../components/world/pictureSet';
import places from './art/places.json';

export type SnakePiece = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

/** The two that fill the screen, in units; as MEADOW and TREES in `art/snake.py`. */
export const MEADOW = { url: URLS.meadow ?? '', width: 1400, height: 1100 };
/** The trees stand on the middle of their picture. */
export const TREES = { url: URLS.trees ?? '', width: 1400, height: 520 };

export const pieceUrl = (name: SnakePiece): string => URLS[name] ?? '';
export const pieceBox = (name: SnakePiece): readonly number[] => places[name];

/** The head's picture is a grid: each way it turns, from the right on clockwise, with each of its faces. */
const WAYS = 16;
const FACES = ['calm', 'blink', 'open', 'tongue'] as const;
export type Face = (typeof FACES)[number];
const COLUMNS = 8;
const ROWS = (WAYS * FACES.length) / COLUMNS;
export const HEAD_GRID = `${COLUMNS * 100}% ${ROWS * 100}%`;

/** Where in the grid the head that crawls at `angle` with this face is, as a background's position. */
export function headAt(angle: number, face: Face): string {
  const way = ((Math.round((angle / (2 * Math.PI)) * WAYS) % WAYS) + WAYS) % WAYS;
  const cell = way * FACES.length + FACES.indexOf(face);
  const [column, row] = [cell % COLUMNS, Math.floor(cell / COLUMNS)];
  return `${(column / (COLUMNS - 1)) * 100}% ${(row / (ROWS - 1)) * 100}%`;
}

export const SNAKE_PICTURES = pictureSet(
  ['math_snake', 'shape_shift'],
  [
    ...Object.values(URLS),
    animalUrl('hedgehog-walk'),
    animalUrl('hedgehog-walk-right'),
    animalUrl('magpie'),
    animalUrl('leaf'),
  ],
);

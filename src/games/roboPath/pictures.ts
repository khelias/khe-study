/** Roborada's pictures (`art/robo.py`), on the snake's meadow; a unit is the oak's. */
import { byName, pictureSet } from '../../components/world/pictureSet';
import type { RoboWay } from '../../types/game';
import { MEADOW, TREES } from '../mathSnake/pictures';
import places from './art/places.json';

export type RoboPiece = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const pieceUrl = (name: RoboPiece): string => URLS[name] ?? '';
export const pieceBox = (name: RoboPiece): readonly number[] => places[name];

/** The robot's picture is a grid: each way it looks, with each of its frames; as in `art/robo.py`. */
const FRAMES = ['calm', 'blink', 'step-1', 'step-2'] as const;
export type RoboFrame = (typeof FRAMES)[number];
const COLUMNS = 8;
const ROWS = 2;
export const ROBOT_GRID = `${COLUMNS * 100}% ${ROWS * 100}%`;
export function robotAt(way: RoboWay, frame: RoboFrame): string {
  const cell = way * FRAMES.length + FRAMES.indexOf(frame);
  return `${((cell % COLUMNS) / (COLUMNS - 1)) * 100}% ${(Math.floor(cell / COLUMNS) / (ROWS - 1)) * 100}%`;
}

export const ROBO_PICTURES = pictureSet('robo_path', [
  ...Object.values(URLS),
  MEADOW.url,
  TREES.url,
]);

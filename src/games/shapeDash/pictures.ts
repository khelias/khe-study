/** The run's pictures, drawn by `art/run.py`: one unit is the run's own. */
import { byName, pictureSet } from '../../components/world/pictureSet';
import type { ShapeDashShape } from '../../types/game';
import places from './art/places.json';

export type PieceName = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const RUN = pictureSet(Object.values(URLS));

/** The strips of bog repeat every `width`. */
export const STRIP = { width: 1520 };
export type StripName = 'far' | 'middle' | 'near';
export const stripUrl = (name: StripName): string => URLS[name] ?? '';
/** From the boards' top. */
export const stripBox = (name: StripName): { top: number; height: number } => {
  const [, top = 0, , height = 0] = places[name];
  return { top, height };
};

/** Draws a piece where it stands; false, and nothing drawn, while its picture is missing. */
export function drawPiece(ctx: CanvasRenderingContext2D, name: PieceName, x = 0, y = 0): boolean {
  const picture = RUN.image(URLS[name] ?? '');
  const [left = 0, top = 0, width = 0, height = 0] = places[name];
  if (picture) ctx.drawImage(picture, x + left, y + top, width, height);
  return picture !== undefined;
}

export const plateUrl = (shape: ShapeDashShape): string => URLS[`plate-${shape}`] ?? '';
export const plateBox = (shape: ShapeDashShape): readonly number[] => places[`plate-${shape}`];

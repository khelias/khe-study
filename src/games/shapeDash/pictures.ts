/** The run's pictures, drawn by `art/run.py`: one unit is the run's own. */
import { pieceBox as oakBox, pieceUrl as oakUrl } from '../../components/oak/pictures';
import { cellOf, frameAt, stripOf, type Act } from '../../engine/alive';
import { byName, pictureSet } from '../../components/world/pictureSet';
import type { ShapeDashNamedShape } from '../../types/game';
import places from './art/places.json';

export type PieceName = keyof typeof places;

const URLS = byName(
  import.meta.glob<string>('./art/*.{webp,avif}', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

type OakName = 'trunk' | 'nest';

export const RUN = pictureSet('shape_dash', [
  ...Object.values(URLS),
  oakUrl('trunk'),
  oakUrl('nest'),
]);

/** The canvas' pixels to a unit at most; the pictures have 3.5, and an old tablet draws this many. */
export const PICTURE_PIXELS = 2.8;

/** The strips of bog repeat every `width`. */
export const STRIP = { width: 1520 };
export type StripName = 'far' | 'middle' | 'near';
export const stripUrl = (name: StripName): string => URLS[name] ?? '';
/** From the boards' top. */
export const stripBox = (name: StripName): { top: number; height: number } => {
  const [, top = 0, , height = 0] = places[name];
  return { top, height };
};

function draw(
  ctx: CanvasRenderingContext2D,
  url: string,
  [left = 0, top = 0, width = 0, height = 0]: readonly number[],
  x: number,
  y: number,
): boolean {
  const picture = RUN.image(url);
  if (picture) ctx.drawImage(picture, x + left, y + top, width, height);
  return picture !== undefined;
}

/**
 * Draws a piece where it stands, `y` down from the boards; false, and nothing drawn, while its
 * picture is missing.
 */
export const drawPiece = (ctx: CanvasRenderingContext2D, name: PieceName, x = 0, y = 0): boolean =>
  draw(ctx, URLS[name] ?? '', places[name], x, y);

/** How far a stride takes it over the boards, and in how many frames. */
export const { frames: FRAMES, goes: BOUND = 1 } = stripOf(places.run);

/** Draws one frame of a piece that has a grid of them. */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  name: 'run' | 'wait',
  frame: number,
  y = 0,
): void {
  const picture = RUN.image(URLS[name] ?? '');
  if (!picture) return;
  const [left = 0, top = 0, width = 0, height = 0]: readonly number[] = places[name];
  const { column, row, across, down } = cellOf(stripOf(places[name]), frame);
  const [wide, high] = [picture.naturalWidth / across, picture.naturalHeight / down];
  ctx.drawImage(picture, column * wide, row * high, wide, high, left, y + top, width, height);
}

/** Draws the squirrel, or a friend, as it waits: `ms` into what it does. */
export const drawWaiting = (
  ctx: CanvasRenderingContext2D,
  act: Act,
  seed: number,
  ms: number,
  y = 0,
): void => drawFrame(ctx, 'wait', frameAt(stripOf(places.wait), act, seed, ms), y);

/** Draws a piece of the squirrel's oak, where the run ends. */
export const drawOak = (
  ctx: CanvasRenderingContext2D,
  name: OakName,
  x: number,
  y: number,
): boolean => draw(ctx, oakUrl(name), oakBox(name), x, y);

export const pieceUrl = (name: PieceName): string => URLS[name] ?? '';
export const pieceBox = (name: PieceName): readonly number[] => places[name];
export const NUT_URL = pieceUrl('nut');
export const plateUrl = (shape: ShapeDashNamedShape['type']): string =>
  URLS[`plate-${shape}`] ?? '';
export const plateBox = (shape: ShapeDashNamedShape['type']): readonly number[] =>
  places[`plate-${shape}`];

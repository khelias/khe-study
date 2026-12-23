/**
 * The app's small pictures, all on one sheet that `art/sheet.py` builds (ADR 0009): what each emoji in
 * the packs, badges and stickers stands for. A picture is named by its emoji, so the packs stay plain text.
 */
import { useEffect, useSyncExternalStore } from 'react';
import index from './sheet.json';
import url from './sheet.webp';

const places = new Map(index.names.map((name, at) => [name, at]));

/** Packs write some emoji with a variation selector and some without. */
const bare = (emoji: string): string => emoji.replace(/\uFE0F/g, '');

export const hasPicture = (emoji: string): boolean => places.has(bare(emoji));

/** The sheet as a background, scaled so one picture fills the box. */
export function pictureStyle(emoji: string): React.CSSProperties | null {
  const at = places.get(bare(emoji));
  if (at === undefined) return null;
  const x = (at % index.columns) / (index.columns - 1);
  const y = Math.floor(at / index.columns) / (index.rows - 1);
  return {
    backgroundImage: `url(${url})`,
    backgroundSize: `${index.columns * 100}% ${index.rows * 100}%`,
    backgroundPosition: `${x * 100}% ${y * 100}%`,
  };
}

let ready = false;
/** Kept, so the browser does not drop the sheet between games. */
let image: HTMLImageElement | null = null;
const listeners = new Set<() => void>();

/** Fetches the sheet once, and again if it failed. `main.tsx` calls it when the app has started. */
export function fetchPictures(): void {
  if (ready || (image && !(image.complete && !image.naturalWidth))) return;
  image = new Image();
  image.onload = () => {
    ready = true;
    listeners.forEach((listener) => listener());
  };
  image.src = url;
}

/** Draws one picture on a canvas, its middle at x and y; the emoji itself until the sheet has loaded. */
export function drawPicture(
  ctx: CanvasRenderingContext2D,
  emoji: string,
  x: number,
  y: number,
  size: number,
): void {
  const at = places.get(bare(emoji));
  if (!ready || !image || at === undefined) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, x, y);
    ctx.restore();
    return;
  }
  const cell = image.naturalWidth / index.columns;
  const column = at % index.columns;
  const row = Math.floor(at / index.columns);
  ctx.drawImage(
    image,
    column * cell,
    row * cell,
    cell,
    cell,
    x - size / 2,
    y - size / 2,
    size,
    size,
  );
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** True once the sheet can be drawn; until then the emoji itself stands in. */
export function usePicturesReady(): boolean {
  useEffect(fetchPictures, []);
  return useSyncExternalStore(
    subscribe,
    () => ready,
    () => false,
  );
}

const EMOJI = /(\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*)/u;

/** A text cut into emoji that have a picture and the text between them. */
export const splitPictures = (text: string): { text: string; picture: boolean }[] =>
  text
    .split(EMOJI)
    .filter((part) => part !== '')
    .map((part) => ({ text: part, picture: hasPicture(part) }));

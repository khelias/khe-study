/**
 * The app's small pictures, on two sheets that `art/sheet.py` builds (ADR 0009): what each emoji in
 * the packs, badges and stickers stands for. A picture is named by its emoji, so the packs stay plain
 * text. The second sheet holds the pictures that only the word games have.
 */
import { useEffect, useSyncExternalStore } from 'react';
import more from './more.json';
import moreUrl from './more.webp';
import index from './sheet.json';
import url from './sheet.webp';

interface Sheet {
  url: string;
  columns: number;
  rows: number;
  /** Kept, so the browser does not drop the sheet between games. */
  image: HTMLImageElement | null;
  ready: boolean;
}
const sheetOf = (url: string, { columns, rows }: { columns: number; rows: number }): Sheet => ({
  url,
  columns,
  rows,
  image: null,
  ready: false,
});
const MAIN = sheetOf(url, index);
const MORE = sheetOf(moreUrl, more);

const places = new Map<string, { sheet: Sheet; at: number }>();
more.names.forEach((name, at) => places.set(name, { sheet: MORE, at }));
index.names.forEach((name, at) => places.set(name, { sheet: MAIN, at }));

/** Packs write some emoji with a variation selector and some without. */
const bare = (emoji: string): string => emoji.replace(/\uFE0F/g, '');

export const hasPicture = (emoji: string): boolean => places.has(bare(emoji));

/** The sheet as a background, scaled so one picture fills the box. */
export function pictureStyle(emoji: string): React.CSSProperties | null {
  const place = places.get(bare(emoji));
  if (!place) return null;
  const { sheet, at } = place;
  const x = (at % sheet.columns) / (sheet.columns - 1);
  const y = Math.floor(at / sheet.columns) / (sheet.rows - 1);
  return {
    backgroundImage: `url(${sheet.url})`,
    backgroundSize: `${sheet.columns * 100}% ${sheet.rows * 100}%`,
    backgroundPosition: `${x * 100}% ${y * 100}%`,
  };
}

const listeners = new Set<() => void>();

/** Fetches a sheet once, and again if it failed. */
function fetchSheet(sheet: Sheet): void {
  const { image: old } = sheet;
  if (sheet.ready || (old && !(old.complete && !old.naturalWidth))) return;
  const image = new Image();
  image.onload = () => {
    sheet.ready = true;
    listeners.forEach((listener) => listener());
  };
  image.src = sheet.url;
  sheet.image = image;
}

/**
 * Both sheets, the one that home shows first. `ahead.ts` calls it after the app has started, as it does
 * for the games' own pictures: after a deploy a page left open would no longer find them.
 */
export const fetchPictures = (): void => [MAIN, MORE].forEach(fetchSheet);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** True once the picture's sheet can be drawn; until then the emoji itself stands in. */
export function usePictureReady(emoji: string): boolean {
  const sheet = places.get(bare(emoji))?.sheet ?? MAIN;
  useEffect(() => fetchSheet(sheet), [sheet]);
  return useSyncExternalStore(
    subscribe,
    () => sheet.ready,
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

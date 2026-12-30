/** A game's pictures of the lit world: fetched together, and in memory before the game shows. */
import { useEffect, useState } from 'react';

/** Past this the game starts without the pictures still on their way; they show when they come. */
const PATIENCE_MS = 6000;

export interface PictureSet {
  /**
   * Fetches every picture, once, and again those that failed. Called for every set after the app has
   * started, so a deploy while it sits open in the menu does not take them away (`sw.ts`).
   */
  fetch: () => HTMLImageElement[];
  /** The picture in memory, for a canvas; undefined until it is whole. */
  image: (url: string) => HTMLImageElement | undefined;
  /**
   * True once every picture is in memory, so no piece pops in later; a later round starts at once.
   * One that fails does not hold the game back.
   */
  useReady: () => boolean;
}

const sets: { set: PictureSet; mechanics: readonly string[] }[] = [];

/** Until those a screen waits for now are here, nothing is fetched ahead of its turn. */
let awaited: Promise<unknown> = Promise.resolve();
async function nobodyWaits(): Promise<void> {
  for (let last; last !== awaited;) {
    last = awaited;
    await last;
  }
}

/** So long with no picture coming, and those still missing hold nothing up any more. */
const STALLED_MS = 20_000;

/** Every one has loaded or failed, or none comes any more; a slow line that still brings them is waited for. */
const allArrived = (images: readonly HTMLImageElement[]): Promise<void> =>
  new Promise((resolve) => {
    const missing = new Set(images.filter((image) => !image.complete));
    if (missing.size === 0) return resolve();
    let stalled = setTimeout(resolve, STALLED_MS);
    for (const image of missing) {
      const comes = () => {
        missing.delete(image);
        clearTimeout(stalled);
        if (missing.size === 0) resolve();
        else stalled = setTimeout(resolve, STALLED_MS);
      };
      image.addEventListener('load', comes, { once: true });
      image.addEventListener('error', comes, { once: true });
    }
  });

/** What the page shows now is here. */
export const shownArrived = (): Promise<void> => allArrived([...document.images]);

/**
 * Every game's pictures, one game after another, those of the mechanics on offer before the rest: all at
 * once they are 10 MB in the way of what the child looks at or has pressed. `offered` is asked before each,
 * since a child who says its class gets other games; `offeredHere` is called when theirs have come.
 */
export async function fetchPictureSets(
  offered: () => readonly string[],
  offeredHere: () => void,
): Promise<void> {
  const left = [...sets];
  let told = false;
  while (left.length > 0) {
    await nobodyWaits();
    const now = offered();
    const at = left.findIndex(({ mechanics }) => mechanics.some((one) => now.includes(one)));
    if (at < 0 && !told) {
      told = true;
      offeredHere();
    }
    const [next] = left.splice(Math.max(at, 0), 1);
    if (next) await allArrived(next.set.fetch());
  }
  if (!told) offeredHere();
}

/** Every picture asked for, by its url; kept, so the browser does not drop one that is not on the stage yet. */
const kept = new Map<string, HTMLImageElement>();
/** Those a game no longer waits for: they came, failed, or took too long. */
const settled = new Set<string>();
const isWhole = (image: HTMLImageElement | undefined): image is HTMLImageElement =>
  !!image && image.complete && image.naturalWidth > 0;
const isSettled = (url: string) => settled.has(url) || isWhole(kept.get(url));

/** Fetches every picture, once, and again those that failed. */
export const fetchPictures = (urls: readonly string[]): HTMLImageElement[] =>
  urls.map((url) => {
    let image = kept.get(url);
    if (!image || (image.complete && !image.naturalWidth)) {
      image = new Image();
      image.src = url;
      kept.set(url, image);
    }
    return image;
  });

/**
 * True once every one of `urls` is in memory, so no piece pops in later; what was there before is there
 * at once. One that fails does not hold the game back. For pictures known only when they are dealt;
 * others belong to a `pictureSet`, which is fetched when the app starts.
 */
export function usePictures(urls: readonly string[]): boolean {
  const key = urls.join(' ');
  const [shown, setShown] = useState(() => (urls.every(isSettled) ? key : null));
  useEffect(() => {
    const all = key.split(' ').filter(Boolean);
    const show = () => {
      for (const url of all) settled.add(url);
      setShown(key);
    };
    // One that failed before gets another go; the rest are kept.
    const images = fetchPictures(all);
    let left = false;
    const patience = setTimeout(show, PATIENCE_MS);
    // happy-dom has no decode(); a browser without it shows the picture when it comes.
    awaited = Promise.all([awaited, allArrived(images)]);
    void Promise.allSettled(images.map((image) => image.decode?.())).then(() => {
      clearTimeout(patience);
      if (!left) show();
    });
    return () => {
      left = true;
      clearTimeout(patience);
    };
  }, [key]);
  return shown === key;
}

/** `mechanics` are the games that wait for them (`getMechanicIdForGame`). */
export function pictureSet(
  mechanics: string | readonly string[],
  urls: readonly string[],
): PictureSet {
  const set: PictureSet = {
    fetch: () => fetchPictures(urls),
    image: (url) => {
      const image = kept.get(url);
      return isWhole(image) ? image : undefined;
    },
    useReady: () => usePictures(urls),
  };
  sets.push({ set, mechanics: [mechanics].flat() });
  return set;
}

/** `import.meta.glob` keys a picture by its path; a game asks for it by name. */
export function byName(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.\w+$/g, ''), url]),
  );
}

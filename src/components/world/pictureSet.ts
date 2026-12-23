/** A game's pictures of the lit world: fetched together, and in memory before the game shows. */
import { useEffect, useState } from 'react';

/** Past this the game starts without the pictures still on their way; they show when they come. */
const PATIENCE_MS = 6000;

export interface PictureSet {
  /**
   * Fetches every picture, once, and again those that failed. Called for every set when the app has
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

const sets: PictureSet[] = [];

/** Every game's pictures; `main.tsx` calls it when the app has started. */
export const fetchPictureSets = (): void => sets.forEach((set) => set.fetch());

export function pictureSet(urls: readonly string[]): PictureSet {
  /** Kept, so the browser does not drop a picture that is not on the stage yet. */
  const kept = new Map<string, HTMLImageElement>();
  let shown = false;

  const fetch = () =>
    urls.map((url) => {
      let image = kept.get(url);
      if (!image || (image.complete && !image.naturalWidth)) {
        image = new Image();
        image.src = url;
        kept.set(url, image);
      }
      return image;
    });

  const set: PictureSet = {
    fetch,
    image: (url) => {
      const image = kept.get(url);
      return image?.complete && image.naturalWidth ? image : undefined;
    },
    useReady: () => {
      const [ready, setReady] = useState(shown);
      useEffect(() => {
        if (shown) {
          // One that failed before gets another go; the rest are kept.
          fetch();
          return;
        }
        const show = () => {
          shown = true;
          setReady(true);
        };
        let left = false;
        const patience = setTimeout(show, PATIENCE_MS);
        // happy-dom has no decode(); a browser without it shows the picture when it comes.
        void Promise.allSettled(fetch().map((image) => image.decode?.())).then(() => {
          clearTimeout(patience);
          if (!left) show();
        });
        return () => {
          left = true;
          clearTimeout(patience);
        };
      }, []);
      return ready;
    },
  };
  sets.push(set);
  return set;
}

/** `import.meta.glob` keys a picture by its path; a game asks for it by name. */
export function byName(files: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.webp$/g, ''), url]),
  );
}

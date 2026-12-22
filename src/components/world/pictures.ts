/**
 * The lit world's pictures (ADR 0008), drawn by `art/world.py` with one camera and one sun. Each piece
 * knows its place on a stage of 390 by 640 units, so together they are the scene again.
 */
import { useEffect, useState } from 'react';
import places from './art/places.json';
import background from './art/background.webp';
import beam from './art/beam.webp';
import pan from './art/pan.webp';
import pier from './art/pier.webp';
import raft from './art/raft.webp';
import squirrelHappy from './art/squirrel-happy.webp';
import squirrelHold from './art/squirrel-hold.webp';
import squirrelOops from './art/squirrel-oops.webp';
import weight1 from './art/weight-1.webp';
import weight2 from './art/weight-2.webp';
import weight5 from './art/weight-5.webp';
import weight10 from './art/weight-10.webp';
import weightKnown from './art/weight-known.webp';

export type PieceName = keyof typeof places.pieces;

const URLS: Record<PieceName, string> = {
  beam,
  pan,
  pier,
  raft,
  'squirrel-happy': squirrelHappy,
  'squirrel-hold': squirrelHold,
  'squirrel-oops': squirrelOops,
  'weight-1': weight1,
  'weight-2': weight2,
  'weight-5': weight5,
  'weight-10': weight10,
  'weight-known': weightKnown,
};

export const BACKGROUND = { url: background, width: 1860, height: 844 };

const point = ([x = 0, y = 0]: number[]) => ({ x, y });

/** Points the pieces stand on and move about, in stage units, measured when they were drawn. */
export const MARKS = {
  /** What a piece stands on when it is drawn: the foot of a weight or the squirrel. */
  foot: point(places.marks.foot),
  pivot: point(places.marks.pivot),
  /** From the pivot to where a pan hangs. */
  arm: places.marks.arm,
  /** From the pivot down to a level pan's plate. */
  plate: places.marks.plate,
  pier: places.marks.pier,
};

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const pictureUrl = (name: PieceName): string => URLS[name];

/** The box a piece's picture fills when its foot stands at `at`; the picture reaches a little below it. */
export function pieceBox(name: PieceName, at = MARKS.foot, size = 1): Box {
  const [left = 0, top = 0, width = 0, height = 0] = places.pieces[name];
  return {
    left: at.x + (left - MARKS.foot.x) * size,
    top: at.y + (top - MARKS.foot.y) * size,
    width: width * size,
    height: height * size,
  };
}

/** Kept, so the browser does not drop a picture that is not on the stage yet. */
const kept = new Map<string, HTMLImageElement>();
let shown = false;

/**
 * Fetches every picture, once, and again those that failed. `main.tsx` calls it when the app has
 * started, so a deploy while the app sits open in the menu does not take them away (`sw.ts`).
 */
export function fetchWorld(): HTMLImageElement[] {
  return [BACKGROUND.url, ...Object.values(URLS)].map((url) => {
    let image = kept.get(url);
    if (!image || (image.complete && !image.naturalWidth)) {
      image = new Image();
      image.src = url;
      kept.set(url, image);
    }
    return image;
  });
}

/** Past this the game starts without the pictures still on their way; they show when they come. */
const PATIENCE_MS = 6000;

/**
 * True once every picture is in memory, so no piece pops in later; a later round starts at once.
 * One that fails does not hold the game back: `Sprite` leaves a plain block for it.
 */
export function useWorldPictures(): boolean {
  const [ready, setReady] = useState(shown);
  useEffect(() => {
    if (shown) return;
    const show = () => {
      shown = true;
      setReady(true);
    };
    let left = false;
    const patience = setTimeout(show, PATIENCE_MS);
    // happy-dom has no decode(); a browser without it shows the picture when it comes.
    void Promise.allSettled(fetchWorld().map((image) => image.decode?.())).then(() => {
      clearTimeout(patience);
      if (!left) show();
    });
    return () => {
      left = true;
      clearTimeout(patience);
    };
  }, []);
  return ready;
}

/** The clearing on a screen: which picture, how large, and where those stand who call and those by the fire. */
import { isLow } from '../../components/world/fit';
import { byName, pictureSet } from '../../components/world/pictureSet';
import type { Room } from '../../components/world/WorldFrame';
import type { ForestAnimal } from '../../engine/ownForest';
import { clamp } from '../../utils/clamp';
import places from './art/places.json';
import { perchesUp } from './cast';

const URLS = byName(
  import.meta.glob<string>('./art/*.webp', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);
export const CLEARINGS = pictureSet('forest_choir', Object.values(URLS));

export interface Spot {
  x: number;
  y: number;
  /** Pixels to an animals' unit. */
  size: number;
  /** Up on a branch. */
  aloft?: boolean;
}
export interface ChoirLayout {
  url: string;
  picture: Room;
  low: boolean;
  spots: Spot[];
  /** Where birds sit once they were found. */
  perches: Spot[];
  /** How wide a finger's place on one of them may be, up to the next one. */
  apart: number;
  fire: Spot;
  /** So far down the words may come. */
  words: number;
  /** So far down the sky is behind the far trees. */
  shore: number;
  /** Where the nth to come to the fire sits. */
  seat: (n: number) => Spot;
}

/** Larger than they are beside the trees, so that each is told by its shape and hit by a finger. */
const GROWN = 1.3;
const SEATED = 0.92;
const PERCHED = 1.1;
/** Nobody stands nearer to the screen's side. */
const EDGE = 52;
/** The first places are on the trees' upper branches (`art/choir.py`). */
const BRANCHES = 2;
/** A small bird's height, in units. */
const BIRD = 60;

export function layChoir(
  { width, height }: { width: number; height: number },
  safe: Room,
  /** Whom the night brings. */
  guests: readonly ForestAnimal[],
): ChoirLayout {
  const name = width < height * 0.9 ? 'tall' : 'wide';
  const drawn = places[name];
  const low = isLow({ width, height });
  const k = Math.max(width / drawn.width, height / drawn.height);
  const picture = {
    left: (width - drawn.width * k) / 2,
    // On a low screen the birds in the trees have to be under the bar.
    top: low ? 0 : height - drawn.height * k,
    width: drawn.width * k,
    height: drawn.height * k,
  };
  const at = (one: { x: number; y: number; size: number }, grown = 1): Spot => ({
    x: picture.left + one.x * k,
    y: picture.top + one.y * k,
    size: one.size * k * grown,
  });
  const fire = at(drawn.fire);
  const foot = safe.top + safe.height - 12;
  const columns = name === 'tall' ? 5 : 8;
  const words = safe.top + (name === 'tall' ? 112 : 58);
  // On a small screen an upper branch is behind the words. Whoever hides there takes the lower one's last perch.
  const last = drawn.perches.length - BRANCHES;
  const isCovered = (branch: number) => {
    const spot = drawn.spots[branch];
    return branch < BRANCHES && !!spot && at(spot).y - BIRD * at(spot, GROWN).size < words;
  };
  const perches = drawn.perches.filter((_, i) => i < last || !isCovered(i - last));
  const inTrees = Math.min(perches.length, guests.filter(perchesUp).length);
  const rows = Math.max(1, Math.ceil((guests.length - inTrees) / columns));
  const across = Math.min(width - 24, name === 'tall' ? 560 : 980);
  // The first row sits just in front of the fire, the last one at the foot.
  const first = fire.y + (foot - fire.y) * (rows > 2 ? 0.42 : rows > 1 ? 0.54 : 0.72);
  const size = Math.min(across / columns / 92, (foot - fire.y) / (rows * 74)) * (low ? 1.15 : 1.05);
  return {
    url: URLS[name]!,
    picture,
    low,
    spots: drawn.spots.map((spot, i) => {
      const there = at(isCovered(i) ? drawn.perches[last + i]! : spot, GROWN);
      return { ...there, x: clamp(there.x, EDGE, width - EDGE), aloft: i < BRANCHES };
    }),
    apart: Math.abs(drawn.perches[0]!.x - drawn.perches[2]!.x) * k,
    perches: perches.map((perch) => ({ ...at(perch, PERCHED), aloft: true })),
    fire,
    words,
    shore: picture.top + (drawn.horizon + drawn.height * 0.1) * k,
    seat: (n) => {
      const row = Math.min(rows - 1, Math.floor(n / columns));
      const i = n % columns;
      // From the middle outwards, one on each side.
      const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2);
      const middle = width / 2 + (columns % 2 ? 0 : (across / columns) * -0.5);
      return {
        x: middle + (side * across) / columns + (row % 2 ? (across / columns) * 0.18 : 0),
        y: first + ((foot - first) * row) / Math.max(1, rows - 1),
        size: size * SEATED,
      };
    },
  };
}

/** Where each of those who came is now: a bird in a tree while there is room, everyone else by the fire. */
export function seated(
  { perches, seat }: Pick<ChoirLayout, 'perches' | 'seat'>,
  who: readonly ForestAnimal[],
): Spot[] {
  let up = 0;
  let down = 0;
  return who.map((id) => {
    const perch = perchesUp(id) ? perches[up] : undefined;
    if (perch) up++;
    return perch ?? seat(down++);
  });
}

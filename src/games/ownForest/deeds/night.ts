/** Draft: the night deed. Animals hide in the dark, and the light of a torch finds them. */
import { shuffle } from '../../../engine/rng';
import type { RngFunction } from '../../../types/game';
import type { ForestThing } from '../../../engine/ownForest';
import { aboutIn, type Haunt, type Member } from './cast';

/** A hiding place: by a thing, so many units to its right and up. */
export interface Hide {
  by: ForestThing;
  dx: number;
  up: number;
  haunt: Haunt;
}

export const HIDES: readonly Hide[] = [
  { by: 'oldtree', dx: 30, up: 128, haunt: 'tree' },
  { by: 'spruce', dx: -34, up: 96, haunt: 'tree' },
  { by: 'spruce', dx: 22, up: 168, haunt: 'tree' },
  { by: 'aspens', dx: -44, up: 150, haunt: 'tree' },
  { by: 'birches', dx: 40, up: 132, haunt: 'tree' },
  { by: 'pond', dx: -78, up: -12, haunt: 'water' },
  { by: 'pond', dx: 84, up: -18, haunt: 'water' },
  { by: 'windthrow', dx: -62, up: 12, haunt: 'ground' },
  { by: 'windthrow', dx: 72, up: 14, haunt: 'ground' },
  { by: 'mound', dx: 66, up: 8, haunt: 'ground' },
  { by: 'stones', dx: -56, up: 12, haunt: 'ground' },
  { by: 'hazel', dx: 52, up: 6, haunt: 'ground' },
  { by: 'stump', dx: -50, up: 10, haunt: 'ground' },
  { by: 'berries', dx: -58, up: 10, haunt: 'ground' },
  { by: 'meadow', dx: 58, up: 4, haunt: 'ground' },
  { by: 'leaves', dx: 48, up: 14, haunt: 'ground' },
];

export interface Hidden {
  who: Member;
  /** Its place, and where it runs to when the light first falls on it. */
  at: number;
  runs?: number;
}

export const soughtAt = (level: number): number => (level < 2 ? 4 : level < 5 ? 5 : 6);

/** Milliseconds the light has to rest on one, and without a find until one calls. */
export const LOOKED = 520;
export const CALLS = 14_000;

/** Whom to look for tonight, and where each hides: first those who were not met the last times. */
export function dealNight(
  level: number,
  month: number,
  lately: readonly string[],
  rng: RngFunction,
  /** One that has to be there. */
  must?: string,
): Hidden[] {
  const about = shuffle(aboutIn(month, true), rng);
  const fresh = about.filter(({ id }) => !lately.includes(id));
  const free = shuffle(
    HIDES.map((_, i) => i),
    rng,
  );
  const take = (haunt: Haunt): number | undefined => {
    const i = free.findIndex((place) => HIDES[place]!.haunt === haunt);
    return i < 0 ? undefined : free.splice(i, 1)[0];
  };
  const hidden: Hidden[] = [];
  const order = [
    ...about.filter(({ id }) => id === must),
    ...fresh,
    ...about.filter((one) => !fresh.includes(one)),
  ];
  for (const who of new Set(order)) {
    if (hidden.length === soughtAt(level)) break;
    const at = take(who.haunt);
    if (at !== undefined) hidden.push({ who, at });
  }
  const runners = hidden.filter(({ who }) => who.walks || who.id === 'flying-squirrel');
  for (const one of runners.slice(0, level < 2 ? 0 : level < 4 ? 1 : 2))
    one.runs = take(one.who.haunt);
  return hidden;
}

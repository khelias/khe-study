/** Draft: whom the storm catches outside, and which of the forest's things is a home for each. */
import { shuffle } from '../../../engine/rng';
import type { ForestHome, ForestThing } from '../../../engine/ownForest';
import type { RngFunction } from '../../../types/game';
import { aboutIn } from './cast';
import type { Place } from './families';
import { YEAR } from './needs';
import { pageOf } from './pages';

/** The hollow is in the old tree. */
const thingOf = (home: ForestHome): ForestThing => (home === 'hollow' ? 'oldtree' : home);
export const homesOf = (id: string): readonly ForestThing[] => [
  ...new Set(pageOf(id).home.at.map(thingOf)),
];

/** Where they are when it begins: open grass, away from the things. */
export const OUTSIDE: readonly Place[] = [
  [0.42, 0.62],
  [0.55, 0.4],
  [0.75, 0.46],
  [0.44, 0.93],
  [0.24, 0.27],
  [0.79, 0.74],
];

export const caughtAt = (level: number): number => (level < 2 ? 4 : level < 4 ? 5 : 6);
/** Seconds until it breaks. */
export const breaksAt = (level: number): number => 95 - level * 8;

/** The one who asks and others, their first homes as far as can be all different. */
export function dealStorm(id: string, level: number, step: number, rng: RngFunction): string[] {
  const { month, dark } = YEAR[step]!;
  const others = shuffle(
    aboutIn(month, dark).filter((one) => one.id !== id),
    rng,
  ).map((one) => one.id);
  const who = [id];
  const count = caughtAt(level);
  const homes = (some: readonly string[]) => some.map((one) => homesOf(one)[0]);
  for (const one of others)
    if (who.length < count && !homes(who).includes(homesOf(one)[0])) who.push(one);
  for (const one of others) if (who.length < count && !who.includes(one)) who.push(one);
  return shuffle(who, rng);
}

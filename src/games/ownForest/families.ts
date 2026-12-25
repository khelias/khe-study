/** The young that are to be led to their families. */
import { YEAR, type ForestAnimal } from '../../engine/ownForest';
import { shuffle } from '../../engine/rng';
import type { RngFunction } from '../../types/game';
import { aboutIn, CAST, memoryOf } from './cast';
import type { Place } from './layout';
import { drawnYoung } from './pictures';
import { youngOf } from './words';
import { restedFirst, type Rested } from '../../engine/rested';

/** Where the families stand and where the young have strayed, for three, four and five of them. */
export const FAMILIES_AT: Readonly<Record<number, readonly Place[]>> = {
  3: [
    [0.17, 0.3],
    [0.5, 0.12],
    [0.83, 0.3],
  ],
  4: [
    [0.15, 0.5],
    [0.34, 0.12],
    [0.67, 0.12],
    [0.85, 0.5],
  ],
  5: [
    [0.14, 0.6],
    [0.18, 0.2],
    [0.5, 0.08],
    [0.82, 0.2],
    [0.86, 0.6],
  ],
};
export const STRAYED_AT: Readonly<Record<number, readonly Place[]>> = {
  3: [
    [0.2, 0.86],
    [0.52, 0.66],
    [0.82, 0.88],
  ],
  4: [
    [0.14, 0.94],
    [0.38, 0.72],
    [0.62, 0.92],
    [0.86, 0.94],
  ],
  5: [
    [0.12, 0.98],
    [0.36, 0.54],
    [0.5, 0.92],
    [0.63, 0.58],
    [0.87, 0.98],
  ],
};

export const familiesAt = (level: number): 3 | 4 | 5 => (level < 3 ? 3 : level < 5 ? 4 : 5);
/** At first the word is enough, for no two share it; later whose it is matters. */
export const byWord = (level: number): boolean => level < 3;

export interface Families {
  /** Who stand there, in the order of their places. */
  who: readonly ForestAnimal[];
  /** Whose young is asked for, in turn. */
  asked: readonly ForestAnimal[];
  /** Whose young is at each place. */
  strayed: readonly ForestAnimal[];
}

/** Two that share the word in the language of the screen are told apart only by whose they are. */
const wordOf = (id: ForestAnimal) => youngOf(id).word;

export function dealFamilies(
  id: ForestAnimal,
  level: number,
  step: number,
  rested: Rested,
  rng: RngFunction,
): Families {
  const count = familiesAt(level);
  const { month } = YEAR[step]!;
  const about = new Set([...aboutIn(month, false), ...aboutIn(month, true)].map((one) => one.id));
  const others = restedFirst(
    CAST.map((one) => one.id).filter((one) => one !== id && drawnYoung(one)),
    memoryOf('young'),
    rested,
    rng,
  ).sort((a, b) => Number(about.has(b)) - Number(about.has(a)));
  const chosen = [id];
  // Those whose young have the same word are told apart only by whose they are.
  if (!byWord(level)) {
    const alike = others.find((one) => wordOf(one) === wordOf(id));
    if (alike) chosen.push(alike);
  }
  for (const one of others) {
    if (chosen.length === count) break;
    if (chosen.includes(one)) continue;
    if (byWord(level) && chosen.some((other) => wordOf(other) === wordOf(one))) continue;
    chosen.push(one);
  }
  return {
    who: shuffle([...chosen], rng),
    asked: [id, ...shuffle(chosen.slice(1), rng)],
    strayed: shuffle([...chosen], rng),
  };
}

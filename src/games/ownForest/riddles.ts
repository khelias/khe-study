/** An animal's riddles: who stands there, and who is meant each time. The clues are in the pack. */
import { YEAR, type ForestAnimal } from '../../engine/ownForest';
import { shuffle } from '../../engine/rng';
import type { RngFunction } from '../../types/game';
import { aboutIn, member, memoryOf } from './cast';
import type { Place } from './layout';
import { restedFirst, type Rested } from '../../engine/rested';

/** Where they stand, the nearest first. */
export const STANDS: readonly Place[] = [
  [0.17, 0.44],
  [0.84, 0.5],
  [0.5, 0.74],
  [0.37, 0.12],
  [0.67, 0.14],
  [0.18, 0.95],
  [0.83, 0.98],
];
export const standAt = (level: number): number =>
  level < 2 ? 4 : level < 4 ? 5 : level < 6 ? 6 : 7;
export const RIDDLES_ASKED = 3;

export interface Round {
  /** Who stand at each place, and who is meant. */
  stand: readonly ForestAnimal[];
  meant: ForestAnimal;
}

/** Whoever asks is not among them; the one that was found goes, and somebody else takes its place. */
export function dealRiddles(
  asker: ForestAnimal,
  level: number,
  step: number,
  rested: Rested,
  rng: RngFunction,
): Round[] {
  const { month, dark } = YEAR[step]!;
  const memory = memoryOf('riddle');
  const pool = restedFirst(
    aboutIn(month, dark).flatMap(({ id }) => (id === asker ? [] : [id])),
    memory,
    rested,
    rng,
  );
  const rounds: Round[] = [];
  const asked: string[] = [];
  let stand = shuffle(pool.splice(0, standAt(level)), rng);
  for (let i = 0; i < RIDDLES_ASKED; i += 1) {
    const free = restedFirst(
      stand.filter((id) => !asked.includes(id)),
      memory,
      rested,
      rng,
    );
    // One that has not been asked of yet, or else one of those it was longest ago.
    const unmet = free.filter((id) => rested.rankOf(memory(id)) <= 0);
    const next = unmet.length > 0 ? unmet : free.slice(0, 2);
    // Later the one meant has others there who fit its first clue nearly as well: of the same haunt.
    const alike = (id: ForestAnimal) =>
      stand.filter((one) => one !== id && member(one).haunt === member(id).haunt).length;
    const meant = level < 4 ? next[0]! : [...next].sort((a, b) => alike(b) - alike(a))[0]!;
    asked.push(meant);
    rounds.push({ stand, meant });
    const comes = pool.shift();
    stand = stand.map((id) => (id === meant && comes ? comes : id));
  }
  return rounds;
}

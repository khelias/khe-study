/** What the forest book tells of each of the forty, in the language of the screen. */
import { ANIMAL_ITEMS } from '../../curriculum/packs/nature/forest';
import { PARTS, seasonOf, type ForestAnimal, type Part } from '../../engine/ownForest';
import { hasVoice } from './calls';
import { drawnYoung } from './pictures';
import { trackOf } from './prints';
import { say } from './words';

/** What it eats, as is true in this month; of any month without one. */
export function foodOf(id: ForestAnimal, month?: number): string {
  const { food, coldFood, springFood } = ANIMAL_ITEMS[id];
  const season = month === undefined ? undefined : seasonOf(month);
  return say(
    (season === 'winter' ? coldFood : season === 'spring' ? springFood : undefined) ?? food,
  );
}
/** All that the book says of its food. */
export const allFoodOf = (id: ForestAnimal): string => {
  const { food, coldFood } = ANIMAL_ITEMS[id];
  return [food, coldFood].flatMap((one) => (one ? [say(one)] : [])).join(' ');
};
export const homeOf = (id: ForestAnimal): string => say(ANIMAL_ITEMS[id].home);
export const movesOf = (id: ForestAnimal): string | undefined => {
  const { moves } = ANIMAL_ITEMS[id];
  return moves && say(moves);
};

/** Whose track, or other sign, can be followed. */
export const hasTrail = (id: ForestAnimal): boolean => trackOf(id) !== undefined;

/** The parts of an animal's page, by what is known and drawn of it. */
export const partsOf = (id: ForestAnimal): readonly Part[] =>
  PARTS.filter((part) => {
    if (part === 'family') return drawnYoung(id);
    if (part === 'voice') return hasVoice(id);
    return part !== 'track' || hasTrail(id);
  });

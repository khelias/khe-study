import { CAMP_PLACES, CAMPS, type Camps } from '../camps';

/** Everything there is for the four camps. */
export const everyThing = Object.fromEntries(
  CAMP_PLACES.map((place) => [place, [...CAMPS[place].small, CAMPS[place].big]]),
) as Camps['things'];

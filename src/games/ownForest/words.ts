/** The words of the animals in the language of the screen, and the sentences they go into. */
import { ANIMAL_ITEMS, THING_NAMES } from '../../curriculum/packs/nature/forest';
import type { Words } from '../../curriculum/packs/nature/forestAnimal';
import type { ForestAnimal, ForestThing, Need, Part } from '../../engine/ownForest';
import { getLocale, getTranslations } from '../../i18n';
import { fill } from '../../utils/fill';
import { GAITS } from './prints';

export const say = (words: Words): string => words[getLocale()];

export const nameOf = (id: ForestAnimal): string => say(ANIMAL_ITEMS[id].name);
export const factOf = (id: ForestAnimal): string => say(ANIMAL_ITEMS[id].fact);
/** The young one's own word, as "kutsikas" or "cub", and all of its name. */
export const youngOf = (id: ForestAnimal): { word: string; young: string } => {
  const { word, young } = ANIMAL_ITEMS[id].family!;
  return { word: say(word), young: say(young) };
};
export const cluesOf = (id: ForestAnimal): readonly string[] => ANIMAL_ITEMS[id].clues.map(say);
export const thingName = (thing: ForestThing): string => say(THING_NAMES[thing]);

export const large = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('et') + text.slice(1);

/** A sentence about an animal, with a large letter at its beginning. */
export const about = (
  template: string,
  id: ForestAnimal,
  more: Record<string, string | number> = {},
): string =>
  large(fill(template, { who: nameOf(id), whose: say(ANIMAL_ITEMS[id].whose), ...more }));

/** What it is followed by: tracks, one trail of slime, or signs. */
export const trailOf = (id: ForestAnimal): 'tracks' | 'slime' | 'signs' => {
  const foot = GAITS[id]?.foot;
  return foot === 'sign' ? 'signs' : foot === 'slime' ? 'slime' : 'tracks';
};

/** What a part is called once it is known whose it is; it goes inside a sentence. */
export const partName = (part: Part, id: ForestAnimal): string => {
  const { partOf } = getTranslations().games.own_forest;
  return fill(partOf[part === 'track' && trailOf(id) === 'signs' ? 'signs' : part], {
    whose: say(ANIMAL_ITEMS[id].whose),
  });
};

const taskOf = ({ kind }: Need) => getTranslations().games.own_forest.tasks[kind];
export const taskTitle = (need: Need): string => about(taskOf(need).title, need.id);
export const taskText = (need: Need): string => {
  const { tracks } = getTranslations().games.own_forest.tasks;
  const trail = trailOf(need.id);
  const by = need.kind === 'tracks' && trail !== 'tracks' ? tracks[trail] : taskOf(need).text;
  return about(by, need.id);
};

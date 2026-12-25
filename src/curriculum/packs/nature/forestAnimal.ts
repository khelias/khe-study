/** What is known of one of the forest's animals, and the pages most of it is from. */
import type { ForestAnimal, ForestHome } from '../../../engine/ownForest';
import type { LocaleCode } from '../../types';

export type Words = Record<LocaleCode, string>;

export interface AnimalItem {
  id: ForestAnimal;
  /** The one species it stands for. */
  species: string;
  name: Words;
  /** As before the word for its track. */
  whose: Words;
  /** The first and the last month it is about; without them it is about all year. */
  months?: readonly [first: number, last: number];
  hours: 'day' | 'night' | 'any';
  /** Where it lives or hides; its sentence tells of the first. */
  homes: readonly ForestHome[];
  home: Words;
  /** What it eats, and what instead in winter and in spring, where the first is not true then. */
  food: Words;
  coldFood?: Words;
  springFood?: Words;
  /** One more thing, to tell others. */
  fact: Words;
  /** How it goes, for one with tracks to follow. */
  moves?: Words;
  /** What it leaves behind, for one that is followed by that instead. */
  sign?: Words;
  /** `word` is the young one's own word, as a child learns it. */
  family?: { male?: Words; female?: Words; young: Words; word: Words };
  /** From one that fits many to one that fits it alone. They say again what else is told here or seen on its picture. */
  clues: readonly [first: Words, second: Words, last: Words];
  /** What it does when it calls, for one with a recording. */
  call?: { does: Words; says: Words; source: string };
  sources: readonly string[];
}

export const BIO = 'https://bio.edu.ee/loomad/';
export const WIKI = 'https://et.wikipedia.org/wiki/';
/** Keskkonnaamet, Jäljeaabits 2015: the tracks, with their sizes. */
export const TRACKS =
  'https://keskkonnaamet.ee/sites/default/files/documents/2021-06/Jaljeaabits_2015.pdf';
export const TRACK_BOOK =
  'https://arhiiv.ejs.ee/wp-content/uploads/2015/02/Ulukite_jaljevihik_2011.pdf';
/** TÜ loodusmuuseum: cones, nuts, a pellet and a gnawed trunk. */
export const SIGNS = 'https://natmuseum.ut.ee/sites/default/files/2022-11/Loodusemitmekesisus.pdf';
/** Eesti Jahimeeste Selts: the year of the forest's animals, with the names of male, female and young. */
export const HUNTERS =
  'https://arhiiv.ejs.ee/wp-content/uploads/2020/01/Abimaterjal-METSLOOMADE-AASTARING-teema-ja-töölehtede-kasutamiseks.pdf';

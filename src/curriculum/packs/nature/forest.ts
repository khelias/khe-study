/**
 * Oma mets: what is true of forty animals of the Estonian forest, and the words for it. Every sentence
 * rests on `sources`; what none of them says is not here. An owl is not said to live in a woodpecker's
 * hollow, since none says so, and the flying squirrel does.
 */
import { FOREST_ANIMALS, type ForestAnimal, type ForestThing } from '../../../engine/ownForest';
import { NATURE_FOREST_ANIMALS_SKILL } from '../../skills/nature';
import type { ContentPack } from '../../types';
import type { AnimalItem, Words } from './forestAnimal';
import { FOREST_BIRDS } from './forestBirds';
import { FOREST_MAMMALS } from './forestMammals';
import { FOREST_OTHERS } from './forestOthers';

const ALL = [...FOREST_MAMMALS, ...FOREST_BIRDS, ...FOREST_OTHERS];

export const NATURE_FOREST_PACK: ContentPack<AnimalItem> = {
  id: 'nature.forest.estonia',
  skillId: NATURE_FOREST_ANIMALS_SKILL.id,
  locale: 'et',
  version: '1.0.0',
  title: { et: 'Eesti metsa loomad', en: 'Animals of the Estonian forest' },
  items: FOREST_ANIMALS.map((id) => ALL.find((one) => one.id === id)!),
};

export const ANIMAL_ITEMS = Object.fromEntries(
  NATURE_FOREST_PACK.items.map((one) => [one.id, one]),
) as Readonly<Record<ForestAnimal, AnimalItem>>;

/** The forest's things, by which somebody lives. */
export const THING_NAMES: Readonly<Record<ForestThing, Words>> = {
  spruce: { et: 'kuusk', en: 'spruce' },
  oldtree: { et: 'vana puu', en: 'old tree' },
  hazel: { et: 'sarapuu', en: 'hazel' },
  stump: { et: 'vana känd', en: 'old stump' },
  leaves: { et: 'lehehunnik', en: 'pile of leaves' },
  pond: { et: 'tiik', en: 'pond' },
  aspens: { et: 'haab ja paju', en: 'aspens and willows' },
  birches: { et: 'kased', en: 'birches' },
  berries: { et: 'mustikad', en: 'bilberries' },
  meadow: { et: 'aas', en: 'meadow' },
  mound: { et: 'urg künkas', en: 'den in a mound' },
  stones: { et: 'samblased kivid', en: 'mossy stones' },
  windthrow: { et: 'langenud puu', en: 'fallen tree' },
};

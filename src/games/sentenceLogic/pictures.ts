import { animalBox, animalUrl, SQUIRREL_URLS } from '../../components/animals/pictures';
import { CLEARING, pieceBox, pieceUrl } from '../../components/oak/pictures';
import type { PieceBox } from '../../components/world/FlatPiece';
import { pictureSet } from '../../components/world/pictureSet';
import {
  itemsOf,
  LANGUAGE_SPATIAL_SENTENCES_PACK,
} from '../../curriculum/packs/language/spatialSentences';
import type { MeadowThing } from '../../engine/hideAndSeek';
import { pieceBox as runBox, pieceUrl as runUrl } from '../shapeDash/pictures';

/** What stands on the meadow, and how large a unit of its picture is in the meadow's units. */
export const THING_PICTURES: Record<MeadowThing, { url: string; box: PieceBox; size: number }> = {
  tree: { url: animalUrl('tree'), box: animalBox('tree'), size: 0.905 },
  house: { url: animalUrl('house'), box: animalBox('house'), size: 0.81 },
  rock: { url: runUrl('boulder'), box: runBox('boulder'), size: 2.28 },
  stump: { url: pieceUrl('stump'), box: pieceBox('stump'), size: 0.955 },
  toadstool: { url: runUrl('mushroom'), box: runBox('mushroom'), size: 2.5 },
};

export const MEADOW = pictureSet('sentence_logic', [
  CLEARING.url,
  ...Object.values(THING_PICTURES).map(({ url }) => url),
  ...SQUIRREL_URLS,
  animalUrl('squirrel-walk'),
  animalUrl('squirrel-walk-right'),
  ...(['fox', 'fox-right', 'fox-walk', 'fox-walk-right'] as const).map(animalUrl),
  animalUrl('heap'),
  animalUrl('leaf'),
  ...itemsOf(LANGUAGE_SPATIAL_SENTENCES_PACK.items, 'animal').map(({ id }) => animalUrl(id)),
]);

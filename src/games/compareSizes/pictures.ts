import { animalUrl, SQUIRREL_URLS } from '../../components/animals/pictures';
import { CLEARING, pieceUrl } from '../../components/oak/pictures';
import { pictureSet } from '../../components/world/pictureSet';
import { NUT_URL } from '../shapeDash/pictures';

export { NUT_URL };

export const RACE = pictureSet('compare_sizes', [
  CLEARING.url,
  NUT_URL,
  pieceUrl('stump'),
  ...SQUIRREL_URLS,
  animalUrl('magpie'),
  animalUrl('heap'),
  animalUrl('leaf'),
]);

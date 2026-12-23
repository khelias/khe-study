import { animalUrl } from '../../components/animals/pictures';
import { CLEARING, pieceUrl } from '../../components/oak/pictures';
import { pictureSet } from '../../components/world/pictureSet';
import { NUT_URL } from '../shapeDash/pictures';

export { NUT_URL };

export const RACE = pictureSet([
  CLEARING.url,
  NUT_URL,
  pieceUrl('stump'),
  pieceUrl('squirrel-happy'),
  pieceUrl('squirrel-oops'),
  animalUrl('magpie-1'),
  animalUrl('magpie-2'),
  animalUrl('heap'),
  animalUrl('leaf'),
]);

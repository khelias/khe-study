import { animalUrl, type AnimalName } from '../../components/animals/pictures';
import { CLEARING } from '../../components/oak/pictures';
import { pictureSet } from '../../components/world/pictureSet';
import { SINGERS, type Singer } from '../../engine/songTrain';

/** The words whose animal is alive here; any other picture is the small one from the sheet. */
const LIVING = {
  '🐸': 'frog',
  '🦆': 'duck',
  '🐭': 'mouse',
  '🦉': 'owl',
  '🦔': 'hedgehog',
  '🐰': 'rabbit',
  '🦊': 'fox',
  '🐻': 'bear',
  '🐌': 'snail',
  '🐓': 'rooster',
} as const satisfies Record<string, AnimalName>;
type Living = (typeof LIVING)[keyof typeof LIVING];

export const livingOf = (picture: string): Living | undefined =>
  LIVING[picture as keyof typeof LIVING];

export const voiceOf = (picture: string): Singer | undefined =>
  SINGERS.find((who) => who === livingOf(picture));

export const CLEARING_PICTURES = pictureSet(
  ['picture_pairs', 'memory_math'],
  [
    CLEARING.url,
    animalUrl('squirrel-right'),
    ...(['heap', 'leaf', 'sign', 'magpie'] as const).map(animalUrl),
    ...Object.values(LIVING).map(animalUrl),
  ],
);

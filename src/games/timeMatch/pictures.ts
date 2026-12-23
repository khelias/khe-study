import { animalBox, animalUrl, type AnimalName } from '../../components/animals/pictures';
import homeUrl from '../../components/scenes/home.webp';
import { pictureSet } from '../../components/world/pictureSet';
import type { Act } from '../../engine/alive';
import type { DayEventId } from '../../engine/dayClock';

export interface Happening {
  name: AnimalName;
  /** Where in the home scene, in shares of its picture. */
  at: readonly [number, number];
  /** Its width there, in the scene's units. */
  width: number;
  /** The class that moves it. */
  move: 'crow' | 'hop' | 'swim' | 'drive' | 'fly';
  /** The class for one that goes on moving where it came to. */
  then?: 'lies';
  /** Its picture while it moves, for one that has legs. */
  walk?: AnimalName;
  /** What it does once there. */
  act?: Act;
}

export const HAPPENINGS: Record<DayEventId, Happening> = {
  rooster: { name: 'rooster', at: [0.565, 0.58], width: 164, move: 'crow', act: 'sing' },
  duck: { name: 'duck', at: [0.5, 0.82], width: 166, move: 'swim' },
  soup: { name: 'soup', at: [0.557, 0.7], width: 138, move: 'hop' },
  train: { name: 'train', at: [0.529, 0.475], width: 122, move: 'drive' },
  frog: {
    name: 'frog',
    at: [0.463, 0.725],
    width: 151,
    move: 'hop',
    walk: 'frog-walk',
    act: 'sing',
  },
  bear: {
    name: 'bear',
    at: [0.581, 0.665],
    width: 166,
    move: 'drive',
    then: 'lies',
    walk: 'bear-walk',
    act: 'sleep',
  },
  owl: { name: 'owl', at: [0.592, 0.49], width: 148, move: 'hop', act: 'sing' },
  bat: { name: 'bat', at: [0.5, 0.46], width: 145, move: 'fly' },
  hedgehog: {
    name: 'hedgehog',
    at: [0.545, 0.76],
    width: 158,
    move: 'drive',
    walk: 'hedgehog-walk',
  },
};

/** Pixels to a unit of the animal's picture, for its width in the scene. */
export const sizeOf = ({ name, width }: Happening): number => width / (animalBox(name)[2] ?? width);

export const HOME_URL = homeUrl;
export const DAY_PICTURES = pictureSet([
  homeUrl,
  ...Object.values(HAPPENINGS).flatMap(({ name, walk }) =>
    (walk ? [name, walk] : [name]).map(animalUrl),
  ),
]);

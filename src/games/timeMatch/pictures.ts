import { animalUrl, type AnimalName } from '../../components/animals/pictures';
import homeUrl from '../../components/scenes/home.webp';
import { pictureSet } from '../../components/world/pictureSet';
import type { Act } from '../../engine/alive';
import type { DayEventId } from '../../engine/dayClock';

export interface Happening {
  name: AnimalName;
  /** Where in the home scene, in shares of its picture. */
  at: readonly [number, number];
  /** Its size there, in the scene's units to one of its own. */
  size: number;
  /** The class that moves it. */
  move: 'lands' | 'hop' | 'swim' | 'drive' | 'walk' | 'fly';
  /** Its picture while it moves, for one that has legs. */
  walk?: AnimalName;
  /** What it does once there. */
  act?: Act;
}

export const HAPPENINGS: Record<DayEventId, Happening> = {
  rooster: { name: 'rooster', at: [0.565, 0.58], size: 1.07, move: 'lands', act: 'sing' },
  duck: { name: 'duck', at: [0.5, 0.82], size: 1.25, move: 'swim' },
  soup: { name: 'soup', at: [0.557, 0.7], size: 1.07, move: 'hop' },
  train: { name: 'train', at: [0.529, 0.475], size: 0.67, move: 'drive' },
  frog: {
    name: 'frog',
    at: [0.463, 0.725],
    size: 1.25,
    move: 'walk',
    walk: 'frog-walk',
    act: 'sing',
  },
  bear: {
    name: 'bear',
    at: [0.581, 0.665],
    size: 1.25,
    move: 'walk',
    walk: 'bear-walk',
    act: 'sleep',
  },
  owl: { name: 'owl', at: [0.592, 0.49], size: 1.17, move: 'lands', act: 'sing' },
  bat: { name: 'bat', at: [0.5, 0.46], size: 1.52, move: 'fly' },
  hedgehog: {
    name: 'hedgehog',
    at: [0.545, 0.76],
    size: 1.19,
    move: 'walk',
    walk: 'hedgehog-walk',
  },
};

export const HOME_URL = homeUrl;
export const DAY_PICTURES = pictureSet('time_match', [
  homeUrl,
  ...Object.values(HAPPENINGS).flatMap(({ name, walk }) =>
    (walk ? [name, walk] : [name]).map(animalUrl),
  ),
]);

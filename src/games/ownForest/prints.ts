/** How each animal sets its tracks one after another, after the photographs of Ulukite jäljevihik (2011). */
import type { ForestAnimal } from '../../engine/ownForest';
import { TRACKS, type Track } from './tracks';

/** What it leaves is no print but a thing of its own colour. */
export const tintOf = (id: ForestAnimal): string =>
  id in GAITS && (GAITS[id]!.foot === 'sign' || GAITS[id]!.foot === 'slime')
    ? `deed-tint-${id}`
    : '';

export const trackOf = (id: ForestAnimal): Track | undefined => TRACKS[id];

/** What sort of foot it is, so that the first trails are easy to tell apart and the later ones are not. */
export type Foot = 'paw' | 'hoof' | 'leap' | 'bird' | 'slime' | 'sign';

export interface Gait {
  foot: Foot;
  /** From one track, or one group of them, to the next, in tracks' lengths. */
  step: number;
  /** How far to the side of the middle the feet fall by turns. */
  side: number;
  /** Tracks set down together: across and along the way, in tracks' lengths. */
  group?: readonly (readonly [across: number, along: number])[];
  /** Strays from a straight line. */
  sways?: number;
  /** It goes back in its own tracks and leaps aside. */
  doubles?: boolean;
}

const PAIR: Gait['group'] = [
  [-0.42, 0.1],
  [0.42, -0.1],
];
export const GAITS: Readonly<Partial<Record<ForestAnimal, Gait>>> = {
  wolf: { foot: 'paw', step: 1.55, side: 0.06 },
  fox: { foot: 'paw', step: 1.6, side: 0.05 },
  'raccoon-dog': { foot: 'paw', step: 1.45, side: 0.28, sways: 1 },
  lynx: { foot: 'paw', step: 1.7, side: 0.14 },
  bear: { foot: 'paw', step: 1.35, side: 0.42 },
  badger: { foot: 'paw', step: 1.3, side: 0.34 },
  beaver: { foot: 'paw', step: 1.35, side: 0.4 },
  hedgehog: { foot: 'paw', step: 1.35, side: 0.36, sways: 0.6 },
  otter: {
    foot: 'paw',
    step: 3,
    side: 0,
    group: [
      [-0.5, 1],
      [0.4, 0.45],
      [-0.4, -0.35],
      [0.5, -0.95],
    ],
  },
  marten: { foot: 'paw', step: 2.9, side: 0, group: PAIR },
  stoat: { foot: 'paw', step: 3.2, side: 0, group: PAIR },
  moose: { foot: 'hoof', step: 1.6, side: 0.26 },
  'red-deer': { foot: 'hoof', step: 1.55, side: 0.2 },
  'roe-deer': { foot: 'hoof', step: 1.7, side: 0.2 },
  boar: { foot: 'hoof', step: 1.35, side: 0.26 },
  rabbit: { foot: 'leap', step: 2, side: 0, doubles: true },
  squirrel: { foot: 'leap', step: 1.9, side: 0 },
  mouse: { foot: 'leap', step: 1.7, side: 0 },
  duck: { foot: 'bird', step: 1.25, side: 0.3 },
  snail: { foot: 'slime', step: 0.95, side: 0 },
  woodpecker: { foot: 'sign', step: 2.3, side: 0.2 },
  owl: { foot: 'sign', step: 2.3, side: 0.2 },
  'flying-squirrel': { foot: 'sign', step: 2.3, side: 0.2 },
  capercaillie: { foot: 'bird', step: 1.35, side: 0.06 },
};

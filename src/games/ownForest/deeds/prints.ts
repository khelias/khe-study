/**
 * Draft: the tracks that the first game does not have, in the same box of 100, and how each animal sets them
 * one after another. Both after the photographs of Ulukite jäljevihik (2011).
 */
import type { ForestAnimal } from '../../../engine/ownForest';
import { TRACKS, type Track } from '../tracks';

/** A hoof's two halves, `wide` from the middle, and the two small ones behind, where they are seen. */
const hoof = (
  wide: number,
  top: number,
  low: number,
  small?: readonly [number, number],
): Track => ({
  shapes: [-1, 1].map((s) => {
    const x = (d: number) => 50 + s * d;
    const mid = (top + low) / 2;
    return `M${x(3)} ${top} C${x(wide * 0.6)} ${top} ${x(wide)} ${mid - 8} ${x(wide)} ${mid + 6} C${x(wide)} ${low} ${x(wide * 0.75)} ${low + 3} ${x(wide * 0.45)} ${low} C${x(4)} ${low - 3} ${x(2.5)} ${mid + 6} ${x(2.5)} ${mid} C${x(2)} ${mid - 14} ${x(1.5)} ${top + 6} ${x(3)} ${top}Z`;
  }),
  pads: small && [
    [50 - small[0], small[1], 6.5, 5, 24],
    [50 + small[0], small[1], 6.5, 5, -24],
  ],
});

const MORE: Readonly<Record<string, Track>> = {
  // As a large dog's: four strong toes with claws, and a broad pad.
  wolf: {
    pads: [
      [38, 30, 9.5, 14, -5],
      [62, 30, 9.5, 14, 5],
      [20, 50, 9, 13.5, -15],
      [80, 50, 9, 13.5, 15],
    ],
    claws: [
      [36, 14, 35, 4],
      [64, 14, 65, 4],
      [15, 36, 12, 26],
      [85, 36, 88, 26],
    ],
    shapes: ['M50 52 C62 52 75 67 75 79 C75 90 60 86 50 86 C40 86 25 90 25 79 C25 67 38 52 50 52Z'],
  },
  // Rounder than the fox's, with the toes spread like a fan.
  'raccoon-dog': {
    pads: [
      [38, 28, 8.5, 10.5, -10],
      [62, 28, 8.5, 10.5, 10],
      [18, 46, 8, 10, -30],
      [82, 46, 8, 10, 30],
    ],
    claws: [
      [35, 16, 33, 8],
      [65, 16, 67, 8],
      [12, 36, 8, 29],
      [88, 36, 92, 29],
    ],
    shapes: ['M50 47 C61 47 71 60 70 71 C69 80 58 77 50 77 C42 77 31 80 30 71 C29 60 39 47 50 47Z'],
    room: 0.85,
  },
  // Five toes side by side, claws far before them, and a pad like a bean.
  badger: {
    pads: [
      [20, 44, 6.5, 8.5, -14],
      [34, 36, 7, 9, -6],
      [50, 33, 7, 9, 0],
      [66, 36, 7, 9, 6],
      [80, 44, 6.5, 8.5, 14],
    ],
    claws: [
      [16, 28, 14, 14],
      [32, 20, 31, 5],
      [50, 17, 50, 1],
      [68, 20, 69, 5],
      [84, 28, 86, 14],
    ],
    shapes: ['M50 50 C70 48 84 58 82 72 C80 84 66 80 50 80 C34 80 20 84 18 72 C16 58 30 48 50 50Z'],
  },
  // Five round toes spread wide, with skin between them.
  otter: {
    faint: ['M50 72 L14 46 Q24 36 30 24 Q42 26 50 14 Q58 26 70 24 Q76 36 86 46Z'],
    pads: [
      [14, 50, 8, 9, -40],
      [30, 27, 8.5, 10, -16],
      [50, 17, 8.5, 10, 0],
      [70, 27, 8.5, 10, 16],
      [86, 50, 8, 9, 40],
    ],
    shapes: ['M50 46 C63 46 74 60 71 72 C68 83 58 78 50 80 C42 78 32 83 29 72 C26 60 37 46 50 46Z'],
    room: 0.9,
  },
  // Five small toes round a furry foot.
  marten: {
    faint: ['M50 40 C70 40 78 62 72 78 C66 92 34 92 28 78 C22 62 30 40 50 40Z'],
    pads: [
      [22, 46, 6, 7.5, -24],
      [34, 29, 6.5, 8.5, -10],
      [50, 23, 6.5, 8.5, 0],
      [66, 29, 6.5, 8.5, 10],
      [78, 46, 6, 7.5, 24],
      [50, 60, 13, 10],
    ],
    room: 0.72,
  },
  stoat: {
    pads: [
      [30, 40, 6.5, 8, -20],
      [43, 27, 6.5, 9, -6],
      [57, 27, 6.5, 9, 6],
      [70, 40, 6.5, 8, 20],
      [50, 60, 15, 14],
    ],
    room: 0.52,
  },
  // Two broad halves, and behind them the small ones far out to the sides.
  boar: hoof(25, 18, 66, [33, 80]),
  // Narrow and pointed, as small as a finger.
  'roe-deer': { ...hoof(17, 16, 74), room: 0.72 },
  // Larger and rounder; the small ones are seldom seen.
  'red-deer': hoof(24, 12, 80),
  // No feet: a ribbon of slime, each piece of which goes on where the last one ended.
  snail: {
    shapes: [
      'M40 -6 C30 18 64 34 58 54 C54 72 34 84 42 106 L60 106 C54 86 74 74 76 54 C78 32 48 18 58 -6Z',
    ],
  },
  // Signs, drawn like tracks: a cone the woodpecker has pecked ragged,
  woodpecker: {
    shapes: [
      'M50 2 L36 9 L41 16 L30 21 L35 28 L26 33 L31 40 L24 45 L29 52 L25 57 L30 64 L29 69 L34 76 L35 81 L40 88 L44 97 L56 97 L60 88 L65 81 L66 76 L71 69 L70 64 L75 57 L71 52 L76 45 L69 40 L74 33 L65 28 L70 21 L59 16 L64 9 Z',
    ],
    room: 0.8,
  },
  // the owl's pellet with little bones sticking out,
  owl: {
    pads: [[50, 52, 21, 34, 24]],
    claws: [
      [22, 26, 40, 40],
      [66, 24, 58, 40],
      [78, 70, 62, 62],
    ],
    room: 0.8,
  },
  // and the flying squirrel's droppings, like grains of rice in a heap.
  'flying-squirrel': {
    pads: [
      [30, 40, 6, 13, 30],
      [52, 30, 6, 13, -12],
      [70, 44, 6, 13, 50],
      [40, 62, 6, 13, -40],
      [60, 66, 6, 13, 12],
    ],
  },
  // Three thick toes like an arrow, and a short one behind.
  capercaillie: {
    shapes: [
      'M50 6 C56 6 57 24 56 58 L44 58 C43 24 44 6 50 6Z',
      'M46 60 C32 52 14 36 11 26 C15 19 25 23 32 31 L55 52Z',
      'M54 60 C68 52 86 36 89 26 C85 19 75 23 68 31 L45 52Z',
      'M45 56 L55 56 L54 88 C53 95 47 95 46 88Z',
    ],
  },
};

/** What it leaves is no print but a thing of its own colour. */
export const tintOf = (id: string): string =>
  id in GAITS && (GAITS[id]!.foot === 'sign' || GAITS[id]!.foot === 'slime')
    ? `deed-tint-${id}`
    : '';

export const trackOf = (id: string): Track | undefined => MORE[id] ?? TRACKS[id as ForestAnimal];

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
  /** A tail or a belly draws a groove. */
  groove?: 'thin' | 'wide';
  /** It goes back in its own tracks and leaps aside. */
  doubles?: boolean;
}

const PAIR: Gait['group'] = [
  [-0.42, 0.1],
  [0.42, -0.1],
];
export const GAITS: Readonly<Record<string, Gait>> = {
  wolf: { foot: 'paw', step: 1.55, side: 0.06 },
  fox: { foot: 'paw', step: 1.6, side: 0.05 },
  'raccoon-dog': { foot: 'paw', step: 1.45, side: 0.28, sways: 1 },
  lynx: { foot: 'paw', step: 1.7, side: 0.14 },
  bear: { foot: 'paw', step: 1.35, side: 0.42 },
  badger: { foot: 'paw', step: 1.3, side: 0.34 },
  beaver: { foot: 'paw', step: 1.35, side: 0.4, groove: 'wide' },
  hedgehog: { foot: 'paw', step: 1.35, side: 0.36, sways: 0.6 },
  otter: {
    foot: 'paw',
    step: 3,
    side: 0,
    groove: 'wide',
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
  mouse: { foot: 'leap', step: 1.7, side: 0, groove: 'thin' },
  duck: { foot: 'bird', step: 1.25, side: 0.3 },
  snail: { foot: 'slime', step: 0.95, side: 0 },
  woodpecker: { foot: 'sign', step: 2.3, side: 0.2 },
  owl: { foot: 'sign', step: 2.3, side: 0.2 },
  'flying-squirrel': { foot: 'sign', step: 2.3, side: 0.2 },
  capercaillie: { foot: 'bird', step: 1.35, side: 0.06 },
};

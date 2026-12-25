/** The shapes of the animals' tracks in a box of 100, going up, by the booklet of tracks the pack names. */
import type { ForestAnimal } from '../../engine/ownForest';

/** Middle, half width, half height and turn. */
type Pad = readonly [x: number, y: number, rx: number, ry: number, turn?: number];

export interface Track {
  pads?: readonly Pad[];
  /** From the toe's end to the claw's. */
  claws?: readonly (readonly [number, number, number, number])[];
  shapes?: readonly string[];
  /** The skin between the toes and what a tail draws, fainter than the pads. */
  faint?: readonly string[];
  /** Wider than tall or a group of four feet, which needs more room on the ground. */
  room?: number;
}

export const TRACKS: Readonly<Partial<Record<ForestAnimal, Track>>> = {
  // Four toes with claws, long and narrow.
  fox: {
    pads: [
      [40, 31, 7.5, 12, -6],
      [60, 31, 7.5, 12, 6],
      [26, 50, 7, 11.5, -16],
      [74, 50, 7, 11.5, 16],
    ],
    claws: [
      [38, 17, 37, 7],
      [62, 17, 63, 7],
      [21, 37, 18, 27],
      [79, 37, 82, 27],
    ],
    shapes: ['M50 57 C59 57 68 70 67 79 C66 87 57 82 50 82 C43 82 34 87 33 79 C32 70 41 57 50 57Z'],
  },
  // Four round toes and no claws, as wide as it is long.
  lynx: {
    pads: [
      [37, 26, 9.5, 11.5, -10],
      [61, 24, 9.5, 11.5, 8],
      [19, 43, 9, 11, -26],
      [81, 41, 9, 11, 26],
    ],
    shapes: [
      'M50 48 C62 47 77 63 77 76 C77 87 66 87 60 82 C55 86 45 86 40 82 C34 87 23 87 23 76 C23 63 38 49 50 48Z',
    ],
  },
  // Five toes in a row with long claws, and a long sole.
  bear: {
    pads: [
      [22, 24, 8.5, 9.5, -12],
      [37, 18, 7.5, 9, -5],
      [52, 16.5, 7, 8.5, 0],
      [66, 19, 6.5, 8, 6],
      [78, 26, 5.5, 7, 14],
    ],
    claws: [
      [20, 12, 18, 3],
      [36, 7, 35, -1],
      [52, 6, 52, -2],
      [67, 9, 68, 1],
      [81, 17, 84, 10],
    ],
    shapes: [
      'M49 31 C68 30 83 37 80 50 C78 60 69 63 67 75 C65 90 60 98 50 98 C40 98 36 89 34 76 C32 63 17 59 17 46 C17 35 32 32 49 31Z',
    ],
  },
  // Two long pointed hooves, and the two small ones behind them.
  moose: {
    shapes: [
      'M47 12 C38 13 27 32 26 52 C25 67 31 75 38 74 C45 73 47 62 47.5 47 C48 34 49 20 47 12Z',
      'M53 12 C62 13 73 32 74 52 C75 67 69 75 62 74 C55 73 53 62 52.5 47 C52 34 51 20 53 12Z',
    ],
    pads: [
      [30, 88, 6, 7.5, 14],
      [70, 88, 6, 7.5, -14],
    ],
  },
  // A long webbed hind foot, and the groove of the tail beside it.
  beaver: {
    faint: ['M50 74 L17 34 Q28 30 33 17 Q43 18 50 8 Q57 18 67 17 Q72 30 83 34Z'],
    pads: [
      [27, 45, 5, 17, -38],
      [38, 34, 5, 20, -18],
      [50, 30, 5, 21, 0],
      [62, 34, 5, 20, 18],
      [73, 45, 5, 17, 38],
      [50, 73, 14, 23, 0],
    ],
    claws: [
      [15, 31, 10, 26],
      [31, 14, 29, 7],
      [50, 8, 50, 0],
      [69, 14, 71, 7],
      [85, 31, 90, 26],
    ],
  },
  // Three toes with skin between them.
  duck: {
    faint: ['M50 82 L16 27 Q34 32 50 16 Q66 32 84 27Z'],
    shapes: [
      'M47 82 L13 27 L20 22 L51 74Z',
      'M46.5 82 L46.5 12 L53.5 12 L53.5 82Z',
      'M53 82 L87 27 L80 22 L49 74Z',
    ],
    pads: [
      [50, 82, 7, 7],
      [50, 95, 3.5, 5],
    ],
  },
  // Two large hind feet side by side in front, the two small ones one behind the other.
  rabbit: {
    pads: [
      [31, 27, 11, 22, -5],
      [69, 27, 11, 22, 5],
      [47, 65, 7.5, 11],
      [54, 89, 7.5, 11],
    ],
    room: 1.25,
  },
  // Large hind feet wide apart in front, the small front feet behind them, all with toes.
  squirrel: {
    pads: [
      [25, 38, 8.5, 13, -14],
      [13, 20, 3, 7, -30],
      [20, 14, 3, 8, -16],
      [27, 12, 3, 8, -6],
      [34, 15, 3, 7.5, 8],
      [75, 38, 8.5, 13, 14],
      [87, 20, 3, 7, 30],
      [80, 14, 3, 8, 16],
      [73, 12, 3, 8, 6],
      [66, 15, 3, 7.5, -8],
      [39, 82, 6.5, 8.5],
      [32, 69, 2.6, 5.5, -16],
      [39, 66, 2.6, 6],
      [46, 69, 2.6, 5.5, 16],
      [61, 82, 6.5, 8.5],
      [54, 69, 2.6, 5.5, -16],
      [61, 66, 2.6, 6],
      [68, 69, 2.6, 5.5, 16],
    ],
    room: 1.1,
  },
  // Pairs of tiny feet with the line of the tail between them.
  mouse: {
    faint: ['M47 104 Q54 75 49 50 Q45 25 50 -2 L54 -2 Q50 25 54 50 Q59 75 52 104Z'],
    pads: [
      [25, 36, 10, 12, -10],
      [12, 18, 3.6, 8, -28],
      [22, 11, 3.6, 9, -8],
      [33, 15, 3.6, 8, 12],
      [75, 36, 10, 12, 10],
      [88, 18, 3.6, 8, 28],
      [78, 11, 3.6, 9, 8],
      [67, 15, 3.6, 8, -12],
      [32, 88, 8, 9, -8],
      [22, 73, 3, 6.5, -24],
      [31, 69, 3, 7, -4],
      [40, 73, 3, 6.5, 16],
      [70, 88, 8, 9, 8],
      [80, 73, 3, 6.5, 24],
      [71, 69, 3, 7, 4],
      [62, 73, 3, 6.5, -16],
    ],
    room: 0.8,
  },
  // Five toes spread like a small hand's, with long claws.
  hedgehog: {
    pads: [
      [18, 53, 5, 9, -48],
      [32, 34, 5.5, 11, -18],
      [50, 28, 5.5, 12, 0],
      [68, 34, 5.5, 11, 18],
      [82, 53, 5, 9, 48],
    ],
    claws: [
      [9, 46, 2, 40],
      [28, 20, 25, 9],
      [50, 13, 50, 2],
      [72, 20, 75, 9],
      [91, 46, 98, 40],
    ],
    shapes: ['M50 52 C66 50 74 62 71 74 C69 86 60 92 50 92 C40 92 31 86 29 74 C26 62 34 50 50 52Z'],
    room: 0.8,
  },
};

export const roomOf = (animal: ForestAnimal): number => TRACKS[animal]?.room ?? 1;

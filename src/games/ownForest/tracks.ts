/**
 * The shapes of the animals' tracks in a box of 100, going up, after the photographs of
 * Ulukite jäljevihik (2011).
 */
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
}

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
  },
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
  },
  stoat: {
    pads: [
      [30, 40, 6.5, 8, -20],
      [43, 27, 6.5, 9, -6],
      [57, 27, 6.5, 9, 6],
      [70, 40, 6.5, 8, 20],
      [50, 60, 15, 14],
    ],
  },
  // Two broad halves, and behind them the small ones far out to the sides.
  boar: hoof(25, 18, 66, [33, 80]),
  // Narrow and pointed, as small as a finger.
  'roe-deer': hoof(17, 16, 74),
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
  },
  // the owl's pellet with little bones sticking out,
  owl: {
    pads: [[50, 52, 21, 34, 24]],
    claws: [
      [22, 26, 40, 40],
      [66, 24, 58, 40],
      [78, 70, 62, 62],
    ],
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

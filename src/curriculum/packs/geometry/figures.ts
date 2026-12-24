import type { Laid, Shape, Turn } from '../../../engine/blocks';
import { MATH_GEOMETRY_SHAPES_SPATIAL_SKILL } from '../../skills/math';
import type { ContentPack } from '../../types';

export type Paint =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'teal'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'brown'
  | 'white'
  | 'grey';
export interface PaintedBlock extends Laid {
  paint: Paint;
}
/** What a finished figure gets when it comes alive, in cells: an eye, a line, or a filled patch. */
export type Mark =
  { kind: 'eye'; x: number; y: number } | { kind: 'line' | 'patch'; path: string; paint?: Paint };
/** How it then moves. */
export type Motion = 'swims' | 'flies' | 'hops' | 'sways' | 'drives' | 'beats' | 'turns' | 'grows';

export interface FigureItem {
  id: string;
  name: { et: string; en: string };
  /** The same on both sides of its middle: its blocks are the right half, and the left one mirrors them. */
  halved?: boolean;
  blocks: readonly PaintedBlock[];
  marks: readonly Mark[];
  motion: Motion;
}
/** With how hard it is by its number of blocks, which the parent's page shows. */
export type GradedFigure = FigureItem & { difficulty: 'easy' | 'medium' | 'hard' };

const b = (shape: Shape, x: number, y: number, turn: Turn, paint: Paint): PaintedBlock => ({
  shape,
  x,
  y,
  turn,
  paint,
});
const eye = (x: number, y: number): Mark => ({ kind: 'eye', x, y });
const line = (path: string): Mark => ({ kind: 'line', path });
const patch = (path: string, paint: Paint): Mark => ({ kind: 'patch', path, paint });

export const FIGURES: readonly FigureItem[] = [
  {
    id: 'house',
    name: { et: 'maja', en: 'house' },
    blocks: [
      b('gable', 0, 0, 0, 'red'),
      b('block', 0, 2, 0, 'white'),
      b('block', 2, 2, 0, 'white'),
    ],
    marks: [
      patch('M2.6 4V2.7h.8V4z', 'brown'),
      patch('M.6 2.6h.8v.7H.6z', 'blue'),
      line('M1.6 1.5q.4.35.8 0'),
      eye(1.6, 1.15),
      eye(2.4, 1.15),
    ],
    motion: 'hops',
  },
  {
    id: 'fish',
    name: { et: 'kala', en: 'fish' },
    blocks: [
      b('gable', 0, 0, 0, 'orange'),
      b('gable', 0, 2, 2, 'yellow'),
      b('roof', 4, 1, 3, 'red'),
    ],
    marks: [eye(1.1, 1.5), line('M.5 2.25q.4.2.7-.05'), line('M2.4 1.4q.5.6 0 1.2')],
    motion: 'swims',
  },
  {
    id: 'heart',
    name: { et: 'süda', en: 'heart' },
    blocks: [b('dome', 0, 0, 0, 'red'), b('dome', 2, 0, 0, 'red'), b('gable', 0, 1, 2, 'pink')],
    marks: [eye(1.4, 1.1), eye(2.6, 1.1), line('M1.6 1.65q.4.4.8 0')],
    motion: 'beats',
  },
  {
    id: 'mushroom',
    name: { et: 'seen', en: 'mushroom' },
    blocks: [
      b('quarter', 0, 0, 3, 'red'),
      b('quarter', 2, 0, 0, 'red'),
      b('block', 1, 2, 0, 'white'),
    ],
    marks: [
      patch('M1.1.9a.22.22 0 1 0 .01 0M2.9.7a.25.25 0 1 0 .01 0M2 .3a.18.18 0 1 0 .01 0', 'white'),
      eye(1.65, 2.7),
      eye(2.35, 2.7),
      line('M1.75 3.2q.25.25.5 0'),
    ],
    motion: 'hops',
  },
  {
    id: 'icecream',
    name: { et: 'jäätis', en: 'ice cream' },
    blocks: [
      b('quarter', 0, 0, 3, 'pink'),
      b('quarter', 2, 0, 0, 'white'),
      b('gable', 0, 2, 2, 'brown'),
    ],
    marks: [
      eye(1.5, 1.2),
      eye(2.5, 1.2),
      line('M1.7 1.6q.3.3.6 0'),
      line('M1.3 2.3l1.2 1.2M2.7 2.3L1.5 3.5'),
    ],
    motion: 'sways',
  },
  {
    id: 'fir',
    name: { et: 'kuusk', en: 'fir tree' },
    blocks: [b('roof', 1, 0, 0, 'green'), b('gable', 0, 1, 0, 'green'), b('bar', 1, 3, 0, 'brown')],
    marks: [
      patch(
        'M1.2 2.4a.15.15 0 1 0 .01 0M2.8 2.4a.15.15 0 1 0 .01 0M2 1.3a.15.15 0 1 0 .01 0',
        'red',
      ),
      eye(1.7, 2),
      eye(2.3, 2),
      line('M1.8 2.45q.2.2.4 0'),
    ],
    motion: 'sways',
  },
  {
    id: 'boat',
    name: { et: 'paat', en: 'boat' },
    blocks: [
      b('wedge', 0, 0, 3, 'white'),
      b('corner', 2, 1, 0, 'pink'),
      b('corner', 0, 2, 2, 'red'),
      b('bar', 1, 2, 0, 'red'),
      b('corner', 3, 2, 1, 'red'),
    ],
    marks: [eye(1.7, 2.4), eye(2.3, 2.4), line('M1.8 2.7q.2.15.4 0')],
    motion: 'swims',
  },
  {
    id: 'crown',
    name: { et: 'kroon', en: 'crown' },
    blocks: [
      b('corner', 0, 0, 0, 'yellow'),
      b('roof', 1, 0, 0, 'orange'),
      b('corner', 3, 0, 3, 'yellow'),
      b('bar', 0, 1, 0, 'yellow'),
      b('bar', 2, 1, 0, 'yellow'),
    ],
    marks: [
      patch(
        'M2 .55a.17.17 0 1 0 .01 0M.5 1.35a.17.17 0 1 0 .01 0M3.5 1.35a.17.17 0 1 0 .01 0',
        'red',
      ),
      eye(1.6, 1.4),
      eye(2.4, 1.4),
      line('M1.75 1.7q.25.15.5 0'),
    ],
    motion: 'hops',
  },
  {
    id: 'pinwheel',
    name: { et: 'tuulik', en: 'pinwheel' },
    blocks: [
      b('wedge', 0, 0, 2, 'red'),
      b('wedge', 2, 0, 3, 'yellow'),
      b('wedge', 0, 2, 1, 'blue'),
      b('wedge', 2, 2, 0, 'green'),
    ],
    marks: [patch('M2 1.75a.25.25 0 1 0 .01 0', 'white')],
    motion: 'turns',
  },
  {
    id: 'robot',
    name: { et: 'robot', en: 'robot' },
    blocks: [
      b('block', 1, 0, 0, 'grey'),
      b('block', 0, 2, 0, 'blue'),
      b('block', 2, 2, 0, 'blue'),
      b('square', 0, 4, 0, 'grey'),
      b('square', 3, 4, 0, 'grey'),
    ],
    marks: [
      eye(1.6, 0.8),
      eye(2.4, 0.8),
      line('M1.6 1.4h.8'),
      patch('M1.6 2.7h.8v.6h-.8z', 'yellow'),
    ],
    motion: 'hops',
  },
  {
    id: 'whale',
    name: { et: 'vaal', en: 'whale' },
    blocks: [
      b('quarter', 0, 1, 3, 'blue'),
      b('block', 2, 1, 0, 'blue'),
      b('wedge', 4, 1, 1, 'blue'),
      b('roof', 5, 0, 2, 'teal'),
    ],
    marks: [
      eye(1.2, 2.1),
      line('M.35 2.6q.5.2.9-.1'),
      line('M2 .8q-.1-.5-.5-.5M2 .8q.1-.5.5-.5M2 .8v-.7'),
    ],
    motion: 'swims',
  },
  {
    id: 'car',
    name: { et: 'auto', en: 'car' },
    blocks: [
      b('corner', 1, 0, 3, 'blue'),
      b('bar', 2, 0, 0, 'blue'),
      b('corner', 4, 0, 0, 'blue'),
      b('beam', 0, 1, 0, 'red'),
      b('beam', 3, 1, 0, 'red'),
      b('dome', 0, 2, 2, 'grey'),
      b('dome', 4, 2, 2, 'grey'),
    ],
    marks: [eye(4.6, 1.4), eye(5.4, 1.4), line('M4.75 1.72q.25.15.5 0')],
    motion: 'drives',
  },
  {
    id: 'rocket',
    name: { et: 'rakett', en: 'rocket' },
    blocks: [
      b('roof', 1, 0, 0, 'red'),
      b('block', 1, 1, 0, 'white'),
      b('block', 1, 3, 0, 'white'),
      b('corner', 0, 4, 3, 'blue'),
      b('corner', 3, 4, 0, 'blue'),
      b('roof', 1, 5, 2, 'orange'),
    ],
    marks: [
      patch('M2 1.4a.6.6 0 1 0 .01 0', 'teal'),
      eye(1.8, 1.9),
      eye(2.2, 1.9),
      line('M1.85 2.25q.15.15.3 0'),
    ],
    motion: 'flies',
  },
  {
    id: 'cat',
    name: { et: 'kass', en: 'cat' },
    blocks: [
      b('corner', 0, 0, 0, 'orange'),
      b('corner', 3, 0, 3, 'orange'),
      b('block', 0, 1, 0, 'orange'),
      b('block', 2, 1, 0, 'orange'),
      b('slice', 0, 3, 2, 'yellow'),
      b('bar', 1, 3, 0, 'yellow'),
      b('slice', 3, 3, 1, 'yellow'),
    ],
    marks: [
      eye(1.1, 2),
      eye(2.9, 2),
      patch('M1.8 2.6h.4l-.2.25z', 'pink'),
      line(
        'M2 2.85q-.2.4-.5.2M2 2.85q.2.4.5.2M.9 2.7L.1 2.6M.9 2.95l-.8.15M3.1 2.7l.8-.1M3.1 2.95l.8.15',
      ),
    ],
    motion: 'hops',
  },
  {
    id: 'duck',
    name: { et: 'part', en: 'duck' },
    blocks: [
      b('disc', 4, 0, 0, 'yellow'),
      b('corner', 6, 1, 1, 'orange'),
      b('corner', 0, 2, 2, 'yellow'),
      b('quarter', 1, 2, 2, 'yellow'),
      b('block', 3, 2, 0, 'yellow'),
      b('slice', 5, 2, 1, 'yellow'),
    ],
    marks: [eye(5.2, 0.8), line('M2.4 2.6q.8 1 1.7 0')],
    motion: 'swims',
  },
  {
    id: 'turtle',
    name: { et: 'kilpkonn', en: 'turtle' },
    blocks: [
      b('quarter', 0, 0, 3, 'green'),
      b('quarter', 2, 0, 0, 'green'),
      b('slice', 4, 1, 0, 'teal'),
      b('beam', 0, 2, 0, 'teal'),
      b('beam', 3, 2, 0, 'teal'),
      b('square', 0, 3, 0, 'teal'),
      b('square', 3, 3, 0, 'teal'),
    ],
    marks: [eye(4.4, 1.7), line('M5.2 2.4q.35.25.6-.05'), line('M1.2 1.3l.8-.6.8.6v.6H1.2z')],
    motion: 'drives',
  },
  {
    id: 'train',
    name: { et: 'vedur', en: 'steam engine' },
    blocks: [
      b('bar', 0, 0, 0, 'red'),
      b('block', 0, 1, 0, 'blue'),
      b('bar', 2, 2, 0, 'blue'),
      b('square', 4, 1, 0, 'grey'),
      b('square', 4, 2, 0, 'blue'),
      b('corner', 5, 2, 0, 'red'),
      b('dome', 0, 3, 2, 'grey'),
      b('dome', 3, 3, 2, 'grey'),
    ],
    marks: [
      patch('M.5 1.4h1v.8h-1z', 'white'),
      eye(3.6, 2.4),
      eye(4.3, 2.4),
      line('M3.8 2.72q.2.15.4 0'),
    ],
    motion: 'drives',
  },
  {
    id: 'castle',
    name: { et: 'loss', en: 'castle' },
    blocks: [
      b('roof', 0, 0, 0, 'red'),
      b('roof', 4, 0, 0, 'red'),
      b('block', 0, 1, 0, 'grey'),
      b('block', 4, 1, 0, 'grey'),
      b('bar', 2, 2, 0, 'white'),
      b('beam', 0, 3, 0, 'grey'),
      b('beam', 3, 3, 0, 'grey'),
    ],
    marks: [
      patch('M2.6 4v-.7a.4.4 0 0 1 .8 0V4z', 'brown'),
      patch('M.75 2.4v-.6a.25.25 0 0 1 .5 0v.6zM4.75 2.4v-.6a.25.25 0 0 1 .5 0v.6z', 'yellow'),
      eye(2.6, 2.4),
      eye(3.4, 2.4),
      line('M2.8 2.72q.2.15.4 0'),
    ],
    motion: 'hops',
  },
  {
    id: 'tulip',
    name: { et: 'tulp', en: 'tulip' },
    blocks: [
      b('corner', 0, 0, 0, 'pink'),
      b('roof', 1, 0, 0, 'pink'),
      b('corner', 3, 0, 3, 'pink'),
      b('slice', 0, 1, 2, 'red'),
      b('bar', 1, 1, 0, 'red'),
      b('slice', 3, 1, 1, 'red'),
      b('corner', 1, 2, 2, 'green'),
      b('corner', 2, 2, 1, 'green'),
      b('roof', 1, 3, 2, 'green'),
    ],
    marks: [eye(1.6, 1.3), eye(2.4, 1.3), line('M1.75 1.65q.25.2.5 0')],
    motion: 'grows',
  },
  {
    id: 'lighthouse',
    name: { et: 'majakas', en: 'lighthouse' },
    blocks: [
      b('roof', 1, 0, 0, 'red'),
      b('bar', 1, 1, 0, 'yellow'),
      b('block', 1, 2, 0, 'white'),
      b('block', 1, 4, 0, 'red'),
      b('corner', 0, 5, 3, 'brown'),
      b('corner', 3, 5, 0, 'brown'),
    ],
    marks: [
      eye(1.7, 2.7),
      eye(2.3, 2.7),
      line('M1.8 3.15q.2.2.4 0'),
      line('M.8 1.5H-.2M3.2 1.5h1'),
    ],
    motion: 'sways',
  },
  {
    id: 'butterfly',
    name: { et: 'liblikas', en: 'butterfly' },
    halved: true,
    blocks: [b('wedge', 0, 0, 3, 'purple'), b('wedge', 0, 2, 2, 'pink')],
    marks: [
      line('M2 .9Q1.8.3 1.4.2M2 .9Q2.2.3 2.6.2'),
      patch('M2 .75c.55 0 .5.7.35 1.4L2 3.4 1.65 2.15C1.5 1.45 1.45.75 2 .75z', 'yellow'),
      eye(1.8, 1.2),
      eye(2.2, 1.2),
      line('M1.85 1.55q.15.15.3 0'),
    ],
    motion: 'flies',
  },
  {
    id: 'heart-half',
    name: { et: 'süda', en: 'heart' },
    halved: true,
    blocks: [b('dome', 0, 0, 0, 'red'), b('wedge', 0, 1, 1, 'pink')],
    marks: [eye(1.4, 1.1), eye(2.6, 1.1), line('M1.6 1.65q.4.4.8 0')],
    motion: 'beats',
  },
  {
    id: 'fir-half',
    name: { et: 'kuusk', en: 'fir tree' },
    halved: true,
    blocks: [
      b('corner', 0, 0, 0, 'green'),
      b('wedge', 0, 1, 0, 'green'),
      b('square', 0, 3, 0, 'brown'),
    ],
    marks: [eye(1.7, 2), eye(2.3, 2), line('M1.8 2.45q.2.2.4 0')],
    motion: 'sways',
  },
  {
    id: 'cat-half',
    name: { et: 'kass', en: 'cat' },
    halved: true,
    blocks: [
      b('corner', 1, 0, 3, 'orange'),
      b('block', 0, 1, 0, 'orange'),
      b('square', 0, 3, 0, 'yellow'),
      b('slice', 1, 3, 1, 'yellow'),
    ],
    marks: [
      eye(1.1, 2),
      eye(2.9, 2),
      patch('M1.8 2.6h.4l-.2.25z', 'pink'),
      line('M2 2.85q-.2.4-.5.2M2 2.85q.2.4.5.2'),
    ],
    motion: 'hops',
  },
  {
    id: 'castle-half',
    name: { et: 'loss', en: 'castle' },
    halved: true,
    blocks: [
      b('roof', 1, 0, 0, 'red'),
      b('block', 1, 1, 0, 'grey'),
      b('square', 0, 2, 0, 'white'),
      b('beam', 0, 3, 0, 'grey'),
    ],
    marks: [
      patch('M2.6 4v-.7a.4.4 0 0 1 .8 0V4z', 'brown'),
      eye(2.6, 2.4),
      eye(3.4, 2.4),
      line('M2.8 2.72q.2.15.4 0'),
    ],
    motion: 'hops',
  },
  {
    id: 'rocket-half',
    name: { et: 'rakett', en: 'rocket' },
    halved: true,
    blocks: [
      b('corner', 0, 0, 0, 'red'),
      b('bar', 0, 1, 1, 'white'),
      b('bar', 0, 3, 1, 'white'),
      b('corner', 1, 4, 0, 'blue'),
      b('corner', 0, 5, 1, 'orange'),
    ],
    marks: [
      patch('M2 1.4a.6.6 0 1 0 .01 0', 'teal'),
      eye(1.8, 1.9),
      eye(2.2, 1.9),
      line('M1.85 2.25q.15.15.3 0'),
    ],
    motion: 'flies',
  },
];

export interface BlockWish {
  /** Blocks into a shadow, the other half of a figure, or a figure after a model. */
  kind: 'fill' | 'mirror' | 'copy';
  /** The model is to be built as it is, as a mirror shows it, or on its side. */
  look?: 'same' | 'mirror' | 'side';
}
/** A round's four figures, from a level on. */
export interface BlockRound {
  minLevel: number;
  /** How many blocks a figure has. */
  blocks: readonly [least: number, most: number];
  /** The shadow shows where one block ends and the next begins. */
  lines: boolean;
  /** Blocks come turned any way. */
  turned: boolean;
  /** Blocks that belong nowhere. */
  extra: number;
  wishes: readonly [BlockWish, BlockWish, BlockWish, BlockWish];
}
const fill: BlockWish = { kind: 'fill' };
const mirror: BlockWish = { kind: 'mirror' };
const copy = (look: BlockWish['look'] = 'same'): BlockWish => ({ kind: 'copy', look });

/** What each brings that is new is in the locales' `news`. */
export const BLOCK_ROUNDS: readonly BlockRound[] = [
  {
    minLevel: 1,
    blocks: [3, 3],
    lines: true,
    turned: false,
    extra: 0,
    wishes: [fill, fill, fill, fill],
  },
  {
    minLevel: 2,
    blocks: [3, 3],
    lines: true,
    turned: true,
    extra: 0,
    wishes: [fill, fill, fill, fill],
  },
  {
    minLevel: 3,
    blocks: [4, 5],
    lines: true,
    turned: true,
    extra: 0,
    wishes: [fill, fill, fill, fill],
  },
  {
    minLevel: 4,
    blocks: [3, 5],
    lines: false,
    turned: true,
    extra: 0,
    wishes: [fill, fill, fill, fill],
  },
  {
    minLevel: 5,
    blocks: [4, 6],
    lines: false,
    turned: true,
    extra: 0,
    wishes: [fill, mirror, fill, mirror],
  },
  {
    minLevel: 7,
    blocks: [4, 6],
    lines: false,
    turned: true,
    extra: 1,
    wishes: [fill, mirror, fill, mirror],
  },
  {
    minLevel: 9,
    blocks: [6, 9],
    lines: false,
    turned: true,
    extra: 1,
    wishes: [fill, mirror, fill, fill],
  },
  {
    minLevel: 11,
    blocks: [4, 7],
    lines: false,
    turned: true,
    extra: 1,
    wishes: [fill, copy(), mirror, copy()],
  },
  {
    minLevel: 13,
    blocks: [4, 7],
    lines: false,
    turned: true,
    extra: 1,
    wishes: [copy(), copy('mirror'), fill, copy('mirror')],
  },
  {
    minLevel: 15,
    blocks: [5, 8],
    lines: false,
    turned: true,
    extra: 1,
    wishes: [copy('mirror'), copy('side'), fill, copy('side')],
  },
  {
    minLevel: 17,
    blocks: [5, 8],
    lines: false,
    turned: true,
    extra: 2,
    wishes: [fill, copy('side'), mirror, copy('mirror')],
  },
  {
    minLevel: 19,
    blocks: [7, 9],
    lines: false,
    turned: true,
    extra: 2,
    wishes: [fill, copy('mirror'), copy('side'), copy('side')],
  },
];

export const blockRoundAt = (level: number): BlockRound =>
  BLOCK_ROUNDS.reduce((best, one) => (one.minLevel <= level ? one : best));

export const GEOMETRY_FIGURES_PACK: ContentPack<GradedFigure> = {
  id: 'math.geometry_shapes.shape_shift_puzzles',
  skillId: MATH_GEOMETRY_SHAPES_SPATIAL_SKILL.id,
  locale: 'et',
  version: '2.0.0',
  title: { et: 'Kujundipildid', en: 'Block figures' },
  items: FIGURES.map((figure) => ({
    ...figure,
    difficulty: figure.blocks.length > 5 ? 'hard' : figure.blocks.length > 3 ? 'medium' : 'easy',
  })),
};

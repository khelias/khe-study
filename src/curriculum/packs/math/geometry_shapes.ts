import type { ContentPack, LocaleCode } from '../../types';
import type { ShapeDashShape } from '../../../types/game';
import { MATH_GEOMETRY_SHAPES_VERBAL_SKILL } from '../../skills/math';

type Text = Record<LocaleCode, string>;

/** What is true of a shape, as far as a question asks. */
interface ShapeFacts {
  name: Text;
  corners?: number;
  equalSides?: boolean;
  rightAngles?: boolean;
  /** No corners and no straight side. */
  curved?: boolean;
  /** Solids: what it does on a slope, and its faces. */
  rolls?: boolean;
  everyWay?: boolean;
  box?: boolean;
  equalFaces?: boolean;
  roundFaces?: number;
  triangles?: boolean;
}

export const FLAT = [
  'circle',
  'triangle',
  'square',
  'rectangle',
  'pentagon',
  'hexagon',
  'oval',
] as const;
export const SOLID = ['cube', 'cuboid', 'ball', 'pyramid', 'cylinder', 'cone'] as const;
export const HALVES = [
  'half-heart',
  'half-house',
  'half-spruce',
  'half-butterfly',
  'half-mushroom',
  'half-star',
  'half-leaf',
  'half-apple',
] as const;
/** The four that come first. */
export const FIRST_FLAT: readonly ShapeDashShape[] = FLAT.slice(0, 4);

export const SHAPE_FACTS: Record<ShapeDashShape, ShapeFacts> = {
  circle: { name: { et: 'Ring', en: 'Circle' }, corners: 0, curved: true },
  oval: { name: { et: 'Ovaal', en: 'Oval' }, corners: 0, curved: true },
  triangle: { name: { et: 'Kolmnurk', en: 'Triangle' }, corners: 3, equalSides: true },
  square: { name: { et: 'Ruut', en: 'Square' }, corners: 4, equalSides: true, rightAngles: true },
  rectangle: {
    name: { et: 'Ristkülik', en: 'Rectangle' },
    corners: 4,
    equalSides: false,
    rightAngles: true,
  },
  pentagon: { name: { et: 'Viisnurk', en: 'Pentagon' }, corners: 5, equalSides: true },
  hexagon: { name: { et: 'Kuusnurk', en: 'Hexagon' }, corners: 6, equalSides: true },
  cube: { name: { et: 'Kuup', en: 'Cube' }, rolls: false, box: true, equalFaces: true },
  cuboid: { name: { et: 'Risttahukas', en: 'Cuboid' }, rolls: false, box: true, equalFaces: false },
  ball: { name: { et: 'Kera', en: 'Sphere' }, rolls: true, everyWay: true, roundFaces: 0 },
  pyramid: { name: { et: 'Püramiid', en: 'Pyramid' }, rolls: false, triangles: true },
  cylinder: { name: { et: 'Silinder', en: 'Cylinder' }, rolls: true, roundFaces: 2 },
  cone: { name: { et: 'Koonus', en: 'Cone' }, rolls: true, roundFaces: 1 },
  'half-heart': { name: { et: 'Süda', en: 'Heart' } },
  'half-house': { name: { et: 'Maja', en: 'House' } },
  'half-spruce': { name: { et: 'Kuusk', en: 'Spruce' } },
  'half-butterfly': { name: { et: 'Liblikas', en: 'Butterfly' } },
  'half-mushroom': { name: { et: 'Seen', en: 'Mushroom' } },
  'half-star': { name: { et: 'Täht', en: 'Star' } },
  'half-leaf': { name: { et: 'Leht', en: 'Leaf' } },
  'half-apple': { name: { et: 'Õun', en: 'Apple' } },
};

type Fact = Exclude<keyof ShapeFacts, 'name'>;
/** What must be true, each as one value or any of several. */
export type ShapeRule = {
  [F in Fact]?: ShapeFacts[F] | readonly ShapeFacts[F][];
};

export const obeys = (shape: ShapeDashShape, rule: ShapeRule): boolean =>
  (Object.entries(rule) as [Fact, unknown][]).every(([fact, wanted]) => {
    const is = SHAPE_FACTS[shape][fact];
    return Array.isArray(wanted) ? wanted.includes(is) : wanted === is;
  });

/** Rounds of a level are made of these (`src/games/shapeDash/generator.ts`). */
export type ShapeTopic = 'first' | 'sides' | 'solid';

/** Exactly one plate is right: the wrong ones come from the shapes that break the rule. */
export interface ShapeQuestionItem {
  kind: 'shape';
  id: string;
  topic: ShapeTopic;
  prompt: Text;
  rule: ShapeRule;
  /** The shapes the plates are taken from. */
  among: readonly ShapeDashShape[];
  /** The right plate, where the rule holds for something else too: a square is a rectangle. */
  answer?: ShapeDashShape;
}

export interface NumberQuestionItem {
  kind: 'number';
  id: string;
  topic: ShapeTopic;
  prompt: Text;
  answer: number;
  wrong: readonly [number, number];
}

/** A row that repeats, laid with any shapes of the level: `cycle` says which of them goes where. */
export interface ShapeRowItem {
  kind: 'row';
  from: number;
  cycle: readonly number[];
  shown: number;
}

/** A row where each has one corner more, or one fewer. */
export interface CornerRowItem {
  kind: 'corners';
  id: string;
  from: number;
  row: readonly ShapeDashShape[];
  next: ShapeDashShape;
}

/** How far round a figure is, or how long a side when that is told; `{a}` and `{b}` are dealt. */
export interface PerimeterItem {
  kind: 'perimeter';
  id: string;
  prompt: Text;
  /** Sides of one length; without it a rectangle of `a` by `b`. */
  sides?: number;
  back?: true;
}

export type ShapeDashItem =
  ShapeQuestionItem | NumberQuestionItem | ShapeRowItem | CornerRowItem | PerimeterItem;

const ask =
  (topic: ShapeTopic, among: readonly ShapeDashShape[]) =>
  (
    id: string,
    et: string,
    en: string,
    rule: ShapeRule,
    answer?: ShapeDashShape,
  ): ShapeQuestionItem => ({
    kind: 'shape',
    id,
    topic,
    prompt: { et, en },
    rule,
    among,
    ...(answer && { answer }),
  });
const first = ask('first', FIRST_FLAT);
const sides = ask('sides', FLAT);
const solid = ask('solid', SOLID);
const count = (
  topic: ShapeTopic,
  id: string,
  et: string,
  en: string,
  answer: number,
  wrong: readonly [number, number],
): NumberQuestionItem => ({ kind: 'number', id, topic, prompt: { et, en }, answer, wrong });

const SQUARE: ShapeRule = { rightAngles: true, equalSides: true };
const CIRCLE: ShapeRule = { curved: true };

const FIRST: readonly ShapeDashItem[] = [
  first('pick_triangle', 'Milline on kolmnurk?', 'Which is a triangle?', { corners: 3 }),
  first('pick_square', 'Milline on ruut?', 'Which is a square?', SQUARE),
  first('pick_circle', 'Milline on ring?', 'Which is a circle?', CIRCLE),
  first(
    'pick_rectangle',
    'Milline on ristkülik?',
    'Which is a rectangle?',
    { rightAngles: true },
    'rectangle',
  ),
  first('three_corners', 'Millel on 3 nurka?', 'Which has 3 corners?', { corners: 3 }),
  first('four_corners', 'Millel on 4 nurka?', 'Which has 4 corners?', { corners: 4 }),
  first('no_corners', 'Millel ei ole nurki?', 'Which has no corners?', { corners: 0 }),
  first(
    'like_door',
    'Mis kujuga on uks?',
    'What shape is a door?',
    { rightAngles: true },
    'rectangle',
  ),
  first(
    'like_book',
    'Mis kujuga on raamat?',
    'What shape is a book?',
    { rightAngles: true },
    'rectangle',
  ),
  first('like_wheel', 'Mis kujuga on ratas?', 'What shape is a wheel?', CIRCLE),
  first('like_coin', 'Mis kujuga on münt?', 'What shape is a coin?', CIRCLE),
  first('like_pizza', 'Mis kujuga on pitsalõik?', 'What shape is a slice of pizza?', {
    corners: 3,
  }),
  first('like_chessboard', 'Mis kujuga on malelaud?', 'What shape is a chessboard?', SQUARE),
];

const SIDES: readonly ShapeDashItem[] = [
  sides('pick_pentagon', 'Milline on viisnurk?', 'Which is a pentagon?', { corners: 5 }),
  sides('pick_hexagon', 'Milline on kuusnurk?', 'Which is a hexagon?', { corners: 6 }),
  sides('pick_oval', 'Milline on ovaal?', 'Which is an oval?', { curved: true }, 'oval'),
  sides('three_sides', 'Millel on 3 külge?', 'Which has 3 sides?', { corners: 3 }),
  sides('four_sides', 'Millel on 4 külge?', 'Which has 4 sides?', { corners: 4 }),
  sides('five_sides', 'Millel on 5 külge?', 'Which has 5 sides?', { corners: 5 }),
  sides('six_sides', 'Millel on 6 külge?', 'Which has 6 sides?', { corners: 6 }),
  sides('five_corners', 'Millel on 5 nurka?', 'Which has 5 corners?', { corners: 5 }),
  sides('six_corners', 'Millel on 6 nurka?', 'Which has 6 corners?', { corners: 6 }),
  sides('four_equal', 'Millel on 4 võrdset külge?', 'Which has 4 equal sides?', SQUARE),
  sides(
    'four_unequal',
    'Millel on 4 nurka, aga küljed ei ole kõik võrdsed?',
    'Which has 4 corners, but not all sides equal?',
    { corners: 4, equalSides: false },
  ),
  sides(
    'more_corners',
    'Millel on rohkem nurki kui ruudul?',
    'Which has more corners than a square?',
    {
      corners: [5, 6],
    },
  ),
  sides(
    'fewer_corners',
    'Millel on vähem nurki kui ruudul?',
    'Which has fewer corners than a square?',
    { corners: [0, 3] },
  ),
  count(
    'sides',
    'count_rectangle',
    'Mitu nurka on ristkülikul?',
    'How many corners has a rectangle?',
    4,
    [3, 5],
  ),
  count(
    'sides',
    'count_hexagon',
    'Mitu külge on kuusnurgal?',
    'How many sides has a hexagon?',
    6,
    [5, 8],
  ),
  count(
    'sides',
    'two_triangles',
    'Mitu nurka on kahel kolmnurgal kokku?',
    'How many corners have two triangles together?',
    6,
    [3, 5],
  ),
  count(
    'sides',
    'two_squares',
    'Mitu külge on kahel ruudul kokku?',
    'How many sides have two squares together?',
    8,
    [4, 6],
  ),
];

const SOLIDS: readonly ShapeDashItem[] = [
  solid('pick_cube', 'Milline on kuup?', 'Which is a cube?', { box: true, equalFaces: true }),
  solid('pick_cuboid', 'Milline on risttahukas?', 'Which is a cuboid?', { box: true }, 'cuboid'),
  solid('pick_ball', 'Milline on kera?', 'Which is a sphere?', { everyWay: true }),
  solid('pick_pyramid', 'Milline on püramiid?', 'Which is a pyramid?', { triangles: true }),
  solid('pick_cylinder', 'Milline on silinder?', 'Which is a cylinder?', { roundFaces: 2 }),
  solid('pick_cone', 'Milline on koonus?', 'Which is a cone?', { roundFaces: 1 }),
  solid('like_dice', 'Mis kujuga on täring?', 'What shape is a dice?', {
    box: true,
    equalFaces: true,
  }),
  solid('like_ball', 'Mis kujuga on jalgpall?', 'What shape is a football?', { everyWay: true }),
  solid('like_can', 'Mis kujuga on konservipurk?', 'What shape is a tin can?', { roundFaces: 2 }),
  solid(
    'like_shoebox',
    'Mis kujuga on kingakarp?',
    'What shape is a shoebox?',
    { box: true },
    'cuboid',
  ),
  solid('like_ice_cream', 'Mis kujuga on jäätisetuutu?', 'What shape is an ice cream cone?', {
    roundFaces: 1,
  }),
  solid('six_faces', 'Millel on 6 ühesugust tahku?', 'Which has 6 equal faces?', {
    box: true,
    equalFaces: true,
  }),
  solid('two_round', 'Millel on kaks ringikujulist põhja?', 'Which has two round ends?', {
    roundFaces: 2,
  }),
  solid('one_round', 'Millel on üks ringikujuline põhi?', 'Which has one round end?', {
    roundFaces: 1,
  }),
  solid('triangle_faces', 'Millel on kolmnurksed tahud?', 'Which has triangles for faces?', {
    triangles: true,
  }),
  solid('no_edges', 'Millel ei ole ühtegi serva?', 'Which has no edges at all?', {
    everyWay: true,
  }),
  solid('does_not_roll', 'Mis ei veere?', 'Which does not roll?', { rolls: false }),
  solid('rolls_every_way', 'Mis veereb igas suunas?', 'Which rolls every way?', {
    everyWay: true,
  }),
  count('solid', 'cube_faces', 'Mitu tahku on kuubil?', 'How many faces has a cube?', 6, [4, 8]),
];

const ROWS: readonly ShapeDashItem[] = [
  { kind: 'row', from: 1, cycle: [0, 1], shown: 4 },
  { kind: 'row', from: 3, cycle: [0, 0, 1], shown: 5 },
  { kind: 'row', from: 3, cycle: [0, 1, 1], shown: 5 },
  { kind: 'row', from: 5, cycle: [0, 0, 1, 1], shown: 5 },
  { kind: 'row', from: 5, cycle: [0, 1, 2], shown: 5 },
  {
    kind: 'corners',
    id: 'corners_up',
    from: 6,
    row: ['triangle', 'square', 'pentagon'],
    next: 'hexagon',
  },
  {
    kind: 'corners',
    id: 'corners_down',
    from: 6,
    row: ['hexagon', 'pentagon', 'square'],
    next: 'triangle',
  },
];

const perimeter = (id: string, et: string, en: string, sides?: number, back?: true) =>
  ({
    kind: 'perimeter',
    id,
    prompt: { et, en },
    ...(sides && { sides }),
    ...(back && { back }),
  }) satisfies PerimeterItem;

const PERIMETERS: readonly PerimeterItem[] = [
  perimeter(
    'round_square',
    'Ruudu külg on {a} cm. Kui pikk on ümbermõõt?',
    'A square has a side of {a} cm. How long is its perimeter?',
    4,
  ),
  perimeter(
    'round_triangle',
    'Kolmnurga iga külg on {a} cm. Kui pikk on ümbermõõt?',
    'Each side of a triangle is {a} cm. How long is its perimeter?',
    3,
  ),
  perimeter(
    'round_hexagon',
    'Kuusnurga iga külg on {a} cm. Kui pikk on ümbermõõt?',
    'Each side of a hexagon is {a} cm. How long is its perimeter?',
    6,
  ),
  perimeter(
    'round_rectangle',
    'Ristküliku küljed on {a} cm ja {b} cm. Kui pikk on ümbermõõt?',
    'A rectangle is {a} cm by {b} cm. How long is its perimeter?',
  ),
  perimeter(
    'side_of_square',
    'Ruudu ümbermõõt on {a} cm. Kui pikk on külg?',
    'The perimeter of a square is {a} cm. How long is a side?',
    4,
    true,
  ),
  perimeter(
    'side_of_triangle',
    'Võrdsete külgedega kolmnurga ümbermõõt on {a} cm. Kui pikk on külg?',
    'The perimeter of a triangle with equal sides is {a} cm. How long is a side?',
    3,
    true,
  ),
];

export const MATH_GEOMETRY_SHAPES_PACK: ContentPack<ShapeDashItem> = {
  id: 'math.geometry_shapes.shape_dash_basics',
  skillId: MATH_GEOMETRY_SHAPES_VERBAL_SKILL.id,
  locale: 'et',
  version: '3.0.0',
  title: { et: 'Kujundite jooksu geomeetria', en: 'Shape Dash geometry' },
  items: [...FIRST, ...SIDES, ...SOLIDS, ...ROWS, ...PERIMETERS],
};

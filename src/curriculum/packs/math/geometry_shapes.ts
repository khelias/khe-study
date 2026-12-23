import type { ContentPack, LocaleCode } from '../../types';
import type { ShapeDashShape } from '../../../types/game';
import { MATH_GEOMETRY_SHAPES_VERBAL_SKILL } from '../../skills/math';

export interface ShapeDashGateQuestionItem {
  id: string;
  prompt: Record<LocaleCode, string>;
  correctShape: ShapeDashShape;
  /** The level it is asked from. */
  from: number;
  /** The shapes before the one asked for. */
  row?: readonly ShapeDashShape[];
}

export const SHAPE_DASH_SHAPES: readonly ShapeDashShape[] = [
  'triangle',
  'square',
  'pentagon',
  'hexagon',
  'circle',
];

const SHAPE_LABELS: Record<ShapeDashShape, Record<LocaleCode, string>> = {
  triangle: { et: 'Kolmnurk', en: 'Triangle' },
  square: { et: 'Ruut', en: 'Square' },
  pentagon: { et: 'Viisnurk', en: 'Pentagon' },
  hexagon: { et: 'Kuusnurk', en: 'Hexagon' },
  circle: { et: 'Ring', en: 'Circle' },
};

const gate = (
  id: string,
  from: number,
  et: string,
  en: string,
  correctShape: ShapeDashShape,
): ShapeDashGateQuestionItem => ({ id, from, prompt: { et, en }, correctShape });

const next = (
  id: string,
  from: number,
  row: readonly ShapeDashShape[],
  correctShape: ShapeDashShape,
): ShapeDashGateQuestionItem => ({
  ...gate(id, from, 'Mis tuleb järgmisena?', 'What comes next?', correctShape),
  row,
});

const items: ShapeDashGateQuestionItem[] = [
  gate('gate_pick_triangle', 1, 'Milline on kolmnurk?', 'Which is a triangle?', 'triangle'),
  gate('gate_pick_square', 1, 'Milline on ruut?', 'Which is a square?', 'square'),
  gate('gate_pick_circle', 1, 'Milline on ring?', 'Which is a circle?', 'circle'),
  gate('gate_pick_pentagon', 2, 'Milline on viisnurk?', 'Which is a pentagon?', 'pentagon'),
  gate('gate_pick_hexagon', 2, 'Milline on kuusnurk?', 'Which is a hexagon?', 'hexagon'),
  gate('gate_three_sides', 1, 'Millel on 3 külge?', 'Which has 3 sides?', 'triangle'),
  gate('gate_four_sides', 1, 'Millel on 4 külge?', 'Which has 4 sides?', 'square'),
  gate('gate_five_sides', 3, 'Millel on 5 külge?', 'Which has 5 sides?', 'pentagon'),
  gate('gate_six_sides', 3, 'Millel on 6 külge?', 'Which has 6 sides?', 'hexagon'),
  gate('gate_zero_sides', 1, 'Millel ei ole nurki?', 'Which has no corners?', 'circle'),
  gate('gate_three_corners', 2, 'Millel on 3 nurka?', 'Which has 3 corners?', 'triangle'),
  gate('gate_four_corners', 2, 'Millel on 4 nurka?', 'Which has 4 corners?', 'square'),
  gate('gate_five_corners', 3, 'Millel on 5 nurka?', 'Which has 5 corners?', 'pentagon'),
  gate('gate_six_corners', 3, 'Millel on 6 nurka?', 'Which has 6 corners?', 'hexagon'),
  next('gate_next_ab', 1, ['circle', 'square', 'circle', 'square'], 'circle'),
  next('gate_next_ab_2', 1, ['triangle', 'circle', 'triangle', 'circle'], 'triangle'),
  next('gate_next_aab', 3, ['circle', 'circle', 'triangle', 'circle', 'circle'], 'triangle'),
  next('gate_next_abb', 3, ['square', 'hexagon', 'hexagon', 'square', 'hexagon'], 'hexagon'),
  next('gate_next_aabb', 4, ['square', 'square', 'circle', 'circle', 'square'], 'square'),
  next('gate_next_abc', 4, ['triangle', 'square', 'circle', 'triangle', 'square'], 'circle'),
  next('gate_next_abc_2', 5, ['pentagon', 'circle', 'hexagon', 'pentagon', 'circle'], 'hexagon'),
  // One more corner each time, then one fewer.
  next('gate_next_corners', 6, ['triangle', 'square', 'pentagon'], 'hexagon'),
  next('gate_next_corners_down', 6, ['hexagon', 'pentagon', 'square'], 'triangle'),
];

export const MATH_GEOMETRY_SHAPES_PACK: ContentPack<ShapeDashGateQuestionItem> = {
  id: 'math.geometry_shapes.shape_dash_basics',
  skillId: MATH_GEOMETRY_SHAPES_VERBAL_SKILL.id,
  locale: 'et',
  version: '2.0.0',
  title: { et: 'Kujundite jooksu geomeetria', en: 'Shape Dash geometry' },
  items,
};

export function getShapeDashShapeLabel(shape: ShapeDashShape, locale: LocaleCode): string {
  return SHAPE_LABELS[shape][locale];
}

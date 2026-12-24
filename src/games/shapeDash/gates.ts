/** What the five gates of a run ask at a level, and the three plates of each. */
import { getPackItems } from '../../curriculum';
import { stageAt } from '../../curriculum/levelLadder';
import {
  FIRST_FLAT,
  FLAT,
  HALVES,
  MATH_GEOMETRY_SHAPES_PACK,
  SHAPE_FACTS,
  SOLID,
  obeys,
  type CornerRowItem,
  type NumberQuestionItem,
  type PerimeterItem,
  type ShapeDashItem,
  type ShapeQuestionItem,
  type ShapeRowItem,
  type ShapeTopic,
} from '../../curriculum/packs/math/geometry_shapes';
import { leastMet, restedFirst, type Rested } from '../../engine/rested';
import { getRandom, randomInt, shuffle } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type {
  RngFunction,
  ShapeDashGate,
  ShapeDashNamedShape,
  ShapeDashShape,
} from '../../types/game';
import { fill } from '../../utils/fill';

type Topic = ShapeTopic | 'row' | 'half' | 'perimeter';
export type Gate = Omit<ShapeDashGate, 'x'>;

/** The five gates from a level on. Rows alone come first, since they need no reading. */
const ROUNDS: readonly { fromLevel: number; topics: readonly Topic[] }[] = [
  { fromLevel: 1, topics: ['row', 'row', 'row', 'row', 'row'] },
  { fromLevel: 3, topics: ['first', 'first', 'first', 'row', 'row'] },
  { fromLevel: 5, topics: ['sides', 'sides', 'sides', 'row', 'row'] },
  { fromLevel: 9, topics: ['solid', 'solid', 'solid', 'solid', 'row'] },
  { fromLevel: 13, topics: ['half', 'half', 'half', 'solid', 'solid'] },
  { fromLevel: 17, topics: ['perimeter', 'perimeter', 'perimeter', 'half', 'solid'] },
];
const topicsAt = (level: number): readonly Topic[] => (stageAt(ROUNDS, level) ?? ROUNDS[0]!).topics;

/** What a row is laid with. */
const rowShapes = (level: number): readonly ShapeDashShape[] =>
  level < 5 ? FIRST_FLAT : level < 9 ? FLAT : SOLID;

const NEXT = { et: 'Mis tuleb järgmisena?', en: 'What comes next?' };
const OTHER_HALF = { et: 'Milline on teine pool?', en: 'Which is the other half?' };

const named = (type: ShapeDashShape): ShapeDashNamedShape => ({
  type,
  label: SHAPE_FACTS[type].name[getLocale()],
});

/** The right plate among two wrong ones. */
const plates = (
  right: ShapeDashNamedShape,
  wrong: readonly ShapeDashNamedShape[],
  rng: RngFunction,
): Gate['shapes'] =>
  shuffle([right, ...wrong], rng).map((plate) => ({ ...plate, isCorrect: plate === right }));

const shapePlates = (
  right: ShapeDashShape,
  wrong: readonly ShapeDashShape[],
  rng: RngFunction,
): Gate['shapes'] => plates(named(right), wrong.slice(0, 2).map(named), rng);

const number = (value: number): ShapeDashNamedShape => ({ type: 'number', label: String(value) });

function shapeGate(item: ShapeQuestionItem, rng: RngFunction): Gate {
  const right =
    item.answer ??
    getRandom(
      item.among.filter((one) => obeys(one, item.rule)),
      rng,
    )!;
  const wrong = shuffle(
    item.among.filter((one) => !obeys(one, item.rule)),
    rng,
  );
  return {
    contentItemId: item.id,
    prompt: item.prompt[getLocale()],
    shapes: shapePlates(right, wrong, rng),
  };
}

const numberGate = (item: NumberQuestionItem, rng: RngFunction): Gate => ({
  contentItemId: item.id,
  prompt: item.prompt[getLocale()],
  shapes: plates(number(item.answer), item.wrong.map(number), rng),
});

function rowGate(item: ShapeRowItem | CornerRowItem, level: number, rng: RngFunction): Gate {
  const pool = rowShapes(level);
  let row: readonly ShapeDashShape[];
  let next: ShapeDashShape;
  let id: string;
  if (item.kind === 'corners') ({ row, next, id } = item);
  else {
    const picks = shuffle([...pool], rng).slice(0, new Set(item.cycle).size);
    const at = (i: number) => picks[item.cycle[i % item.cycle.length]!]!;
    row = Array.from({ length: item.shown }, (_, i) => at(i));
    next = at(item.shown);
    id = `row ${item.cycle.map((i) => picks[i]).join(' ')}`;
  }
  // Its own shapes first, or the odd one out gives it away.
  const others = shuffle([...(item.kind === 'corners' ? FLAT : pool)], rng);
  const wrong = [...new Set([...others.filter((one) => row.includes(one)), ...others])].filter(
    (one) => one !== next,
  );
  return {
    contentItemId: id,
    prompt: NEXT[getLocale()],
    row: row.map(named),
    shapes: shapePlates(next, wrong, rng),
  };
}

function halfGate(half: ShapeDashShape, rng: RngFunction): Gate {
  const wrong = shuffle(
    HALVES.filter((one) => one !== half),
    rng,
  );
  return {
    contentItemId: half,
    prompt: OTHER_HALF[getLocale()],
    row: [named(half)],
    shapes: shapePlates(half, wrong, rng),
  };
}

function perimeterGate({ id, prompt, sides, back }: PerimeterItem, rng: RngFunction): Gate {
  const a = randomInt(2, 10, rng);
  const b = randomInt(2, a > 2 ? a - 1 : 5, rng);
  const round = sides ? sides * a : 2 * (a + b);
  const answer = back ? a : round;
  // One side too few or too many, or the two sides added once or multiplied.
  const slips = back
    ? [a + 1, a - 1, round / 2, a + 2]
    : sides
      ? [round - a, round + a, a * a, round + 1]
      : [a + b, a * b, 2 * a + b, round + 2];
  const wrong = shuffle(
    [...new Set(slips)].filter((n) => n > 0 && n !== answer && Number.isInteger(n)),
    rng,
  );
  return {
    contentItemId: id,
    prompt: fill(prompt[getLocale()], { a: back ? round : a, b }),
    shapes: plates(number(answer), wrong.slice(0, 2).map(number), rng),
  };
}

/** The gates of a run, each something else, the least met first. */
export function dealGates(level: number, rng: RngFunction, rested: Rested): Gate[] {
  const items = getPackItems<ShapeDashItem>(MATH_GEOMETRY_SHAPES_PACK.id);
  const asked = new Set<string>();
  const fresh = <T>(pool: readonly T[], idOf: (one: T) => string): T =>
    restedFirst(
      pool.filter((one) => !asked.has(idOf(one))),
      idOf,
      rested,
      rng,
    )[0]!;
  const rows = items.filter(
    (item) => (item.kind === 'row' || item.kind === 'corners') && item.from <= level,
  );
  const gateOf = (topic: Topic): Gate => {
    if (topic === 'half')
      return halfGate(
        fresh(HALVES, (one) => one),
        rng,
      );
    if (topic === 'row')
      return leastMet(
        () => {
          for (;;) {
            const gate = rowGate(getRandom(rows, rng) as ShapeRowItem | CornerRowItem, level, rng);
            if (!asked.has(gate.contentItemId)) return gate;
          }
        },
        ({ contentItemId }) => [contentItemId],
        rested,
      );
    if (topic === 'perimeter') {
      const all = items.filter((item) => item.kind === 'perimeter');
      return perimeterGate(
        fresh(all, ({ id }) => id),
        rng,
      );
    }
    const all = items.filter(
      (item) => (item.kind === 'shape' || item.kind === 'number') && item.topic === topic,
    ) as (ShapeQuestionItem | NumberQuestionItem)[];
    const item = fresh(all, ({ id }) => id);
    return item.kind === 'number' ? numberGate(item, rng) : shapeGate(item, rng);
  };
  return shuffle([...topicsAt(level)], rng).map((topic) => {
    const gate = gateOf(topic);
    asked.add(gate.contentItemId);
    return gate;
  });
}

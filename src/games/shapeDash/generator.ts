import { getPackItems } from '../../curriculum';
import {
  MATH_GEOMETRY_SHAPES_PACK,
  SHAPE_DASH_SHAPES,
  getShapeDashShapeLabel,
  type ShapeDashGateQuestionItem,
} from '../../curriculum/packs/math/geometry_shapes';
import { BOARD, BOUNCE_S, GATE_HALF, JUMP_S } from '../../engine/shapeDash';
import { shuffle, uid } from '../../engine/rng';
import { getLocale } from '../../i18n/index';
import type {
  GeneratorContext,
  RngFunction,
  ShapeDashGate,
  ShapeDashObstacleType,
  ShapeDashProblem,
} from '../../types/game';

/** The round is its gates (ADR 0005 point 1). */
export const GATES = 5;

function pickQuestions(
  level: number,
  rng: RngFunction,
  avoid: readonly string[],
): ShapeDashGateQuestionItem[] {
  const pool = getPackItems<ShapeDashGateQuestionItem>(MATH_GEOMETRY_SHAPES_PACK.id).filter(
    (item) => item.from <= level,
  );
  const order = shuffle(pool, rng);
  const fresh = order.filter((item) => !avoid.includes(item.id));
  return [...fresh, ...order.filter((item) => avoid.includes(item.id))].slice(0, GATES);
}

function layGate(question: ShapeDashGateQuestionItem, x: number, rng: RngFunction): ShapeDashGate {
  const lang = getLocale() === 'et' ? 'et' : 'en';
  const named = (type: (typeof SHAPE_DASH_SHAPES)[number]) => ({
    type,
    label: getShapeDashShapeLabel(type, lang),
  });
  const wrong = shuffle(
    SHAPE_DASH_SHAPES.filter((shape) => shape !== question.correctShape),
    rng,
  );
  // A row is asked about with its own shapes first, or the odd one out gives it away.
  const inRow = wrong.filter((shape) => question.row?.includes(shape));
  const others = [...inRow, ...wrong.filter((shape) => !inRow.includes(shape))].slice(0, 2);
  return {
    x,
    contentItemId: question.id,
    prompt: question.prompt[lang],
    row: question.row?.map(named),
    shapes: shuffle([question.correctShape, ...others], rng).map((type) => ({
      ...named(type),
      isCorrect: type === question.correctShape,
    })),
  };
}

function obstacleTypes(level: number): ShapeDashObstacleType[] {
  if (level <= 2) return ['stump', 'gap'];
  if (level === 3) return ['stump', 'gap', 'tallStump', 'boulder'];
  return ['stump', 'gap', 'tallStump', 'boulder', 'branch', 'branch'];
}

/**
 * Lays a run along the walk: five gates, and before each a stretch with something to jump over,
 * so there is neither an empty stretch nor one without room to land.
 */
export function generateShapeDash(
  level: number,
  rng: RngFunction = Math.random,
  context: GeneratorContext = {},
): ShapeDashProblem {
  const speed = Math.min(250, 96 + Math.max(1, level) * 14);
  const types = obstacleTypes(level);
  const landing = Math.max(110, 180 - level * 10);
  const spare = Math.max(40, 100 - level * 8);

  const obstacles: ShapeDashProblem['obstacles'] = [];
  const nuts: ShapeDashProblem['nuts'] = [];
  const mushrooms: ShapeDashProblem['mushrooms'] = [];
  const gates: ShapeDashGate[] = [];
  const lay = (x: number, ...places: (readonly [dx: number, y: number])[]) => {
    for (const [dx, y] of places) nuts.push({ id: `nut-${uid(rng)}`, x: x + dx, y });
  };

  let x = 0;
  for (const question of pickQuestions(level, rng, context.avoidContentIds ?? [])) {
    // Time to see the first one after setting off.
    x += speed * 1.2 + 60;
    const count = Math.min(4, 1 + Math.floor((level - 1) / 4) + (rng() < 0.6 ? 1 : 0));
    const bounceAt = level >= 4 && rng() < 0.35 ? Math.floor(rng() * count) : -1;
    for (let i = 0; i < count; i++) {
      if (i === bounceAt) {
        const flight = speed * BOUNCE_S;
        mushrooms.push({ x });
        lay(x, [flight * 0.32, 150], [flight * 0.5, 172], [flight * 0.68, 150]);
        x += flight + landing + rng() * spare;
      }
      const type = types[Math.floor(rng() * types.length)]!;
      // Boards are missing whole.
      const at = type === 'gap' ? Math.round(x / BOARD) * BOARD : x;
      obstacles.push({ x: at, type });
      if (type === 'branch') lay(at, [-34, 20], [0, 20], [34, 20]);
      else lay(at, [-34, 86], [0, 102], [34, 86]);
      x += speed * JUMP_S + landing + rng() * spare;
    }
    x += GATE_HALF;
    gates.push(layGate(question, x, rng));
    x += GATE_HALF;
  }

  return {
    type: 'shape_dash',
    uid: uid(rng),
    scrollSpeed: speed,
    obstacles,
    nuts,
    mushrooms,
    gates,
  };
}

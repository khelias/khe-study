import { getPackItems } from '../../curriculum';
import {
  ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK,
  getConstellationsForLevel,
} from '../../curriculum/packs/astronomy/visibleFromEstonia';
import { nothingMet, restedFirst } from '../../engine/rested';
import { uid } from '../../engine/rng';
import type {
  Constellation,
  GeneratorContext,
  RngFunction,
  StarMapperProblem,
  StarTask,
} from '../../types/game';
import { startRung } from './rungs';
import { equatorialToHorizontal, eveningHour } from './sky/astro';
import { brightStar } from './sky/brightStars';

/** How many figures a round has. */
export const ROUND_FIGURES = 3;
/** A figure is asked when its lowest star stands this many degrees up, clear of the trees. */
const LOWEST = 8;
/** From this level on the round's later figures are looked for. */
export const FINDS_FROM = 6;
const LIT_UNTIL = 2;
const MEDIUM_FROM = 9;
const HARD_FROM = 12;

export const hardestAt = (level: number): Constellation['difficulty'] =>
  level < MEDIUM_FROM ? 'easy' : level < HARD_FROM ? 'medium' : 'hard';

export const isUp = ({ lines }: Constellation, utcMs: number): boolean =>
  lines.flat().every((hip) => {
    const { ra, dec } = brightStar(hip);
    return equatorialToHorizontal(ra, dec, utcMs).alt >= LOWEST;
  });

/** Constellations the learner has brought home or found before. */
export function foundIdsFrom(context: GeneratorContext | undefined): string[] {
  const facts = context?.skillChallenge?.factsKnown ?? {};
  return Object.entries(facts)
    .filter(([, stats]) => stats.correct > 0)
    .map(([id]) => id);
}

/** Degrees between the sky's start and the figure's stars, at least and by chance more. */
const turnFor = (level: number, kind: StarTask['kind']): readonly [number, number] => {
  if (kind === 'find') return [50, 30];
  if (level <= LIT_UNTIL) return [45, 30];
  return level < FINDS_FROM ? [90, 35] : [60, 30];
};

/**
 * star_mapper (Tähistaevas): three figures of tonight's sky over Estonia to bring home to their stars,
 * or one to bring home and two to find. Only the easy ones have a picture, so only they are carried.
 */
export function generateStarMapper(
  level: number,
  rng: RngFunction = Math.random,
  context: GeneratorContext = {},
): StarMapperProblem {
  const sceneUtc = eveningHour(Date.now());
  const all = getPackItems<Constellation>(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id);
  const up = getConstellationsForLevel(all, hardestAt(level)).filter((c) => isUp(c, sceneUtc));
  const inTurn = restedFirst(up, ({ id }) => id, context.rested ?? nothingMet(), rng);
  const finds = level >= FINDS_FROM;
  const carried = inTurn.filter(({ difficulty }) => difficulty === 'easy');
  const chosen = finds
    ? [carried[0]!, ...inTurn.filter((c) => c !== carried[0])].slice(0, ROUND_FIGURES)
    : carried.slice(0, ROUND_FIGURES);

  return {
    type: 'star_mapper',
    uid: uid(rng),
    tasks: chosen.map((constellation, i) => {
      const kind = finds && i > 0 ? 'find' : 'carry';
      const [least, more] = turnFor(level, kind);
      const side = rng() < 0.5 ? -1 : 1;
      return { constellation, kind, turn: Math.round(side * (least + rng() * more)) };
    }),
    sceneUtc,
    lit: level <= LIT_UNTIL ? 'always' : 'near',
    rung: startRung(level),
    others: up,
    foundIds: foundIdsFrom(context),
  };
}

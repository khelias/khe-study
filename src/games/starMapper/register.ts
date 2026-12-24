/**
 * star_mapper mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: bring constellations home to their stars and find them in tonight's sky (Tähistaevas).
 * The fact an answer is recorded under is the constellation, so a found one is
 * `factsKnown[id].correct > 0`.
 */

import { ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL } from '../../curriculum/skills/astronomy';
import { ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK } from '../../curriculum/packs/astronomy/visibleFromEstonia';
import { gameRegistry } from '../registry';
import { STAR_MAPPER_CONFIG } from './config';
import { generateStarMapper, ROUND_FIGURES } from './generator';
import { StarMapperView } from './View';
import type { StarMapperProblem } from '../../types/game';

gameRegistry.register<StarMapperProblem>({
  id: 'star_mapper',
  // Nothing costs a life: the sky can always be turned on, and a wrong figure only says its name.
  round: { kind: 'puzzle', size: ROUND_FIGURES, safe: true },
  // All three lie in one problem.
  nextProblem: () => null,
  component: StarMapperView,
  generator: generateStarMapper,
  config: STAR_MAPPER_CONFIG,
  // The view knows what was tapped or brought home; nothing is typed in.
  validator: () => false,
  skillIds: [ASTRONOMY_VISIBLE_CONSTELLATIONS_SKILL.id],
  contentPackId: ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id,
  itemsOf: (problem) => problem.tasks.map(({ constellation }) => constellation.id),
});

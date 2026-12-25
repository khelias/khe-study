/**
 * own_forest mechanic registration (ADR-0001). The learner's own forest: animals ask for help, and each
 * help is a short game that brings a part of that animal's page in the forest book.
 */
import { NATURE_FOREST_PACK } from '../../curriculum/packs/nature/forest';
import { NATURE_FOREST_ANIMALS_SKILL } from '../../curriculum/skills/nature';
import type { OwnForestProblem } from '../../types/game';
import { gameRegistry } from '../registry';
import { OWN_FOREST_CONFIG } from './config';
import { generateOwnForest } from './generator';
import { NEEDS } from './needs';
import { validateOwnForest } from './validator';
import { OwnForestView } from './View';

gameRegistry.register<OwnForestProblem>({
  id: 'own_forest',
  // A help can go slowly and never badly, so no life is ever lost.
  round: { kind: 'tasks', size: NEEDS, safe: true },
  // Who asks, and for what, is in the learner's forest.
  nextProblem: () => null,
  component: OwnForestView,
  generator: generateOwnForest,
  config: OWN_FOREST_CONFIG,
  validator: validateOwnForest,
  skillIds: [NATURE_FOREST_ANIMALS_SKILL.id],
  contentPackId: NATURE_FOREST_PACK.id,
});

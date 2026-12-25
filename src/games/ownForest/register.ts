/**
 * own_forest mechanic registration (ADR-0001). The learner's own patch of forest: a sign tells who came
 * by, and an animal moves in once the child has given it its home and its food.
 */
import { NATURE_FOREST_PACK } from '../../curriculum/packs/nature/forest';
import { NATURE_FOREST_ANIMALS_SKILL } from '../../curriculum/skills/nature';
import { everythingAsked, FOREST_TASKS } from '../../engine/ownForest';
import type { OwnForestProblem } from '../../types/game';
import { gameRegistry } from '../registry';
import { OWN_FOREST_CONFIG } from './config';
import { generateOwnForest } from './generator';
import { validateOwnForest } from './validator';
import { OwnForestView } from './View';

gameRegistry.register<OwnForestProblem>({
  id: 'own_forest',
  round: { kind: 'tasks', size: FOREST_TASKS },
  // The view deals the round's tasks from the forest as it grows.
  nextProblem: () => null,
  component: OwnForestView,
  generator: generateOwnForest,
  config: OWN_FOREST_CONFIG,
  validator: validateOwnForest,
  skillIds: [NATURE_FOREST_ANIMALS_SKILL.id],
  contentPackId: NATURE_FOREST_PACK.id,
  itemsOf: ({ level }) => everythingAsked(level),
});

/** forest_choir mechanic registration (ADR-0001). A dark forest calls, and the child finds by ear who it is. */
import { NATURE_FOREST_PACK } from '../../curriculum/packs/nature/forest';
import { NATURE_FOREST_ANIMALS_SKILL } from '../../curriculum/skills/nature';
import { askedIn, TASKS } from '../../engine/forestChoir';
import type { ForestChoirProblem } from '../../types/game';
import { gameRegistry } from '../registry';
import { FOREST_CHOIR_CONFIG } from './config';
import { generateForestChoir } from './generator';
import { validateForestChoir } from './validator';
import { ForestChoirView } from './View';

gameRegistry.register<ForestChoirProblem>({
  id: 'forest_choir',
  round: { kind: 'tasks', size: TASKS },
  // The whole night lies in one problem.
  nextProblem: () => null,
  component: ForestChoirView,
  generator: generateForestChoir,
  config: FOREST_CHOIR_CONFIG,
  validator: validateForestChoir,
  skillIds: [NATURE_FOREST_ANIMALS_SKILL.id],
  contentPackId: NATURE_FOREST_PACK.id,
  itemsOf: ({ tasks }) => askedIn(tasks),
});

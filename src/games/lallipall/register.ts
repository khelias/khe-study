/**
 * lallipall mechanic registration (ADR-0001). A game for fun: a grinning ball is thrown so that it
 * bounces and knocks crates down. It practises no skill of the curriculum.
 */
import type { LallipallProblem } from '../../types/game';
import { gameRegistry } from '../registry';
import { LALLIPALL_CONFIG } from './config';
import { generateLallipall } from './generator';
import { validateLallipall } from './validator';
import { LallipallView } from './View';

gameRegistry.register<LallipallProblem>({
  id: 'lallipall',
  round: { kind: 'tasks', size: 3 },
  // The three tracks lie in one problem.
  nextProblem: () => null,
  component: LallipallView,
  generator: generateLallipall,
  config: LALLIPALL_CONFIG,
  validator: validateLallipall,
  itemsOf: ({ tracks }) => tracks,
});

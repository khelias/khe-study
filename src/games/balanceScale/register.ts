/**
 * balance_scale mechanic registration.
 *
 * Importing this module from `src/games/registrations.ts` has the side
 * effect of registering the binding with `gameRegistry`. The shape mirrors
 * the colocated-mechanic pattern targeted by ADR-0001: one folder owns
 * the mechanic's config, generator, validator, view, and registration.
 */

import { MATH_BALANCE_EQUATIONS_PACK } from '../../curriculum/packs/math/balance_equations';
import { MATH_BALANCE_EQUATIONS_SKILL } from '../../curriculum/skills/math';
import { gameRegistry } from '../registry';
import { BALANCE_SCALE_CONFIG } from './config';
import { generateBalanceScale, loadName } from './generator';
import { validateBalanceScale } from './validator';
import { BalanceScaleView } from './View';
import type { BalanceScaleProblem } from '../../types/game';

gameRegistry.register<BalanceScaleProblem>({
  id: 'balance_scale',
  round: { kind: 'tasks', size: 8 },
  component: BalanceScaleView,
  generator: generateBalanceScale,
  config: BALANCE_SCALE_CONFIG,
  validator: validateBalanceScale,
  skillIds: [MATH_BALANCE_EQUATIONS_SKILL.id],
  contentPackId: MATH_BALANCE_EQUATIONS_PACK.id,
  itemsOf: (p) => [loadName(p)],
  cloneProblem: (p) => ({
    ...p,
    display: {
      ...p.display,
      left: [...p.display.left],
      right: [...p.display.right],
      hidden: { ...p.display.hidden },
    },
    weights: [...p.weights],
  }),
});

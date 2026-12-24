/**
 * time_match mechanic registration. See src/games/balanceScale/register.ts
 * for the established colocation pattern (ADR-0001).
 *
 * Mechanic: a day set by the hands of a clock, and then a clock to stop in time.
 */

import { MATH_TIME_READING_PACK } from '../../curriculum/packs/math/time_reading';
import { MATH_TIME_READING_SKILL } from '../../curriculum/skills/math';
import { EVENTS_IN_DAY, STOPS, timesIn } from '../../engine/dayClock';
import { gameRegistry } from '../registry';
import { TIME_MATCH_CONFIG } from './config';
import { generateTimeMatch } from './generator';
import { validateTimeMatch } from './validator';
import { TimeMatchView } from './View';
import type { TimeMatchProblem } from '../../types/game';

gameRegistry.register<TimeMatchProblem>({
  id: 'time_match',
  round: { kind: 'tasks', size: EVENTS_IN_DAY + STOPS },
  // The whole day lies in one problem.
  nextProblem: () => null,
  component: TimeMatchView,
  generator: generateTimeMatch,
  config: TIME_MATCH_CONFIG,
  validator: validateTimeMatch,
  skillIds: [MATH_TIME_READING_SKILL.id],
  contentPackId: MATH_TIME_READING_PACK.id,
  itemsOf: timesIn,
});

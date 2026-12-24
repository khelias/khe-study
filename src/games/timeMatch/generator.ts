import { getPackItems } from '../../curriculum';
import {
  getTimeReadingStage,
  MATH_TIME_READING_PACK,
  stageMinutes,
  type TimeReadingStageItem,
} from '../../curriculum/packs/math/time_reading';
import { dealDayClock, timesIn } from '../../engine/dayClock';
import { leastMet, nothingMet } from '../../engine/rested';
import { uid } from '../../engine/rng';
import type { GeneratorContext, RngFunction, TimeMatchProblem } from '../../types/game';

/** Up to this level the clock is set as another one shows, not only as the sentence says. */
const SHOWN_TO = 4;

export function generateTimeMatch(
  level: number,
  rng: RngFunction = Math.random,
  { rested = nothingMet() }: GeneratorContext = {},
): TimeMatchProblem {
  const stage = getTimeReadingStage(
    getPackItems<TimeReadingStageItem>(MATH_TIME_READING_PACK.id),
    level,
  );
  const { style, stepMinutes: step, from } = stage;
  return {
    type: 'time_match',
    ...leastMet(
      () => dealDayClock(level, { style, step, from, minutes: stageMinutes(stage) }, rng),
      timesIn,
      rested,
    ),
    showsGoal: level <= SHOWN_TO,
    uid: uid(rng),
  };
}

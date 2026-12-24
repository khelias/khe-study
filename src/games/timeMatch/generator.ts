import { getPackItems } from '../../curriculum';
import {
  getTimeReadingStage,
  MATH_TIME_READING_PACK,
  stageMinutes,
  type TimeReadingStageItem,
} from '../../curriculum/packs/math/time_reading';
import { dealDayClock } from '../../engine/dayClock';
import { uid } from '../../engine/rng';
import type { RngFunction, TimeMatchProblem } from '../../types/game';

export function generateTimeMatch(level: number, rng: RngFunction = Math.random): TimeMatchProblem {
  const stage = getTimeReadingStage(
    getPackItems<TimeReadingStageItem>(MATH_TIME_READING_PACK.id),
    level,
  );
  const { style, stepMinutes: step, later } = stage;
  return {
    type: 'time_match',
    ...dealDayClock(level, { style, step, later, minutes: stageMinutes(stage) }, rng),
    uid: uid(rng),
  };
}

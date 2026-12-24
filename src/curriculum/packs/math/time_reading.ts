import type { DayClock, TimeStyle } from '../../../engine/dayClock';
import type { ContentPack, LocaleCode } from '../../types';
import { MATH_TIME_READING_SKILL } from '../../skills/math';

export type TimeReadingFocus =
  | 'full_hour'
  | 'half_hour'
  | 'quarter_hour'
  | 'ten_minutes'
  | 'five_minutes'
  | 'digital'
  | 'later'
  | 'earlier';

export interface TimeReadingStageItem {
  kind: 'stage';
  minLevel: number;
  maxLevel?: number;
  focus: TimeReadingFocus;
  learningOutcome: Record<LocaleCode, string>;
  /** In words, as a 12-hour clock face, or as a day of 24 hours. */
  style: TimeStyle;
  stepMinutes: number;
  allowedMinutes?: readonly number[];
  /** Not the time itself, but how much later or earlier than the one before. */
  from?: DayClock['from'];
}

const ITEMS: readonly TimeReadingStageItem[] = [
  {
    kind: 'stage',
    minLevel: 1,
    maxLevel: 2,
    focus: 'full_hour',
    learningOutcome: { et: 'Täistunni lugemine', en: 'Read full hours' },
    style: 'words',
    stepMinutes: 60,
    allowedMinutes: [0],
  },
  {
    kind: 'stage',
    minLevel: 3,
    maxLevel: 4,
    focus: 'half_hour',
    learningOutcome: { et: 'Täis- ja pooltunni eristamine', en: 'Read full and half hours' },
    style: 'words',
    stepMinutes: 30,
    allowedMinutes: [0, 30],
  },
  {
    kind: 'stage',
    minLevel: 5,
    maxLevel: 6,
    focus: 'quarter_hour',
    learningOutcome: { et: 'Veerandtundide lugemine', en: 'Read quarter hours' },
    style: 'words',
    stepMinutes: 15,
    allowedMinutes: [0, 15, 30, 45],
  },
  {
    kind: 'stage',
    minLevel: 7,
    maxLevel: 8,
    focus: 'ten_minutes',
    learningOutcome: { et: '10-minutilise täpsusega aeg', en: 'Read time to 10 minutes' },
    style: 'dial',
    stepMinutes: 10,
  },
  {
    kind: 'stage',
    minLevel: 9,
    maxLevel: 10,
    focus: 'five_minutes',
    learningOutcome: { et: '5-minutilise täpsusega aeg', en: 'Read time to 5 minutes' },
    style: 'dial',
    stepMinutes: 5,
  },
  {
    kind: 'stage',
    minLevel: 11,
    maxLevel: 12,
    focus: 'digital',
    learningOutcome: {
      et: '24 tunni kellaaeg osutitega kellal',
      en: 'Set the clock hands to a 24-hour time',
    },
    style: 'day',
    stepMinutes: 5,
  },
  {
    kind: 'stage',
    minLevel: 13,
    maxLevel: 16,
    focus: 'later',
    learningOutcome: {
      et: 'Aeg, mis tuleb nii mitme tunni ja minuti pärast',
      en: 'The time so many hours and minutes later',
    },
    from: 'later',
    style: 'day',
    stepMinutes: 5,
  },
  {
    kind: 'stage',
    minLevel: 17,
    focus: 'earlier',
    learningOutcome: {
      et: 'Aeg, mis oli nii mitu tundi ja minutit varem',
      en: 'The time so many hours and minutes earlier',
    },
    from: 'earlier',
    style: 'day',
    stepMinutes: 5,
  },
];

export function getTimeReadingStage(
  items: readonly TimeReadingStageItem[],
  level: number,
): TimeReadingStageItem {
  const stage = items.find(
    (item) => level >= item.minLevel && (item.maxLevel === undefined || level <= item.maxLevel),
  );
  if (!stage) {
    throw new Error(`No time reading stage found for level ${level}`);
  }
  return stage;
}

/** The minutes of an hour a stage asks for. */
export const stageMinutes = ({ allowedMinutes, stepMinutes }: TimeReadingStageItem) =>
  allowedMinutes ?? Array.from({ length: 60 / stepMinutes }, (_, i) => i * stepMinutes);

export const MATH_TIME_READING_PACK: ContentPack<TimeReadingStageItem> = {
  id: 'math.time_reading.core',
  skillId: MATH_TIME_READING_SKILL.id,
  locale: 'et',
  version: '2.0.0',
  title: {
    et: 'Kellaaja lugemise astmed',
    en: 'Reading time stages',
  },
  items: ITEMS,
};

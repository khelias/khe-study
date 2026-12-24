import { describe, expect, it } from 'vitest';
import { getPackItems } from '../../curriculum';
import {
  MATH_TIME_READING_PACK,
  getTimeReadingStage,
  stageMinutes,
  type TimeReadingStageItem,
} from '../../curriculum/packs/math/time_reading';
import {
  DAWN,
  EVENTS_IN_DAY,
  STOPS,
  dayTime,
  dealDayClock,
  inDayOrder,
  judgeStop,
  partOfDay,
  readHands,
  restAt,
  stopGoal,
  timeBetween,
  type DayClock,
} from '../dayClock';
import { createRng } from '../rng';
import { dealt } from './dealt';

const minutesAt = (level: number) => {
  const stage = getTimeReadingStage(
    getPackItems<TimeReadingStageItem>(MATH_TIME_READING_PACK.id),
    level,
  );
  return {
    style: stage.style,
    minutes: stageMinutes(stage),
    step: stage.stepMinutes,
    from: stage.from,
  };
};
const deals = dealt((level, rng) => dealDayClock(level, minutesAt(level), rng));
const HOURS: Record<string, [number, number]> = {
  rooster: [5, 7],
  duck: [8, 10],
  soup: [11, 13],
  train: [14, 16],
  frog: [15, 18],
  bear: [19, 21],
  owl: [21, 23],
  bat: [23, 25],
  hedgehog: [22, 25],
};

describe('a day by the clock', () => {
  it('sets five different things, each at a time that makes sense, on the minutes of the pack', () => {
    deals(({ events }, level) => {
      expect(new Set(events.map((event) => event.id)).size).toBe(EVENTS_IN_DAY);
      expect(new Set(events.map((event) => event.at)).size).toBe(EVENTS_IN_DAY);
      for (const { id, at } of events) {
        const [from, to] = HOURS[id] ?? [0, 0];
        const late = at < from * 60 ? at + 24 * 60 : at;
        expect(late).toBeGreaterThanOrEqual(from * 60);
        expect(late).toBeLessThanOrEqual(to * 60);
        expect(minutesAt(level).minutes).toContain(at % 60);
      }
    });
  });

  it('never asks for what the hands already show', () => {
    deals(({ start, events }) => {
      let before = start;
      for (const { at } of events) {
        expect(readHands(before, at)).toBe('wrong');
        before = at;
      }
    });
  });

  it('says the time in words, then as a dial, then as a day of 24 hours', () => {
    deals(({ style }, level) => {
      expect(style).toBe(level < 7 ? 'words' : level < 11 ? 'dial' : 'day');
    });
  });

  it('asks for stops on the minutes of the pack, far enough ahead to get ready', () => {
    deals((clock, level) => {
      expect(clock.stops).toHaveLength(STOPS + 2);
      let now = DAWN;
      clock.stops.forEach((_, asked) => {
        // The clock stops where the child stops it, not on the goal.
        const goal = stopGoal(clock, asked, now + [0, 8, -12, 27.4, -3][asked]!);
        expect(minutesAt(level).minutes).toContain(goal % 60);
        const ahead = (goal - now + 1440) % 1440;
        expect(ahead).toBeGreaterThanOrEqual(138);
        expect(ahead / clock.pace).toBeLessThan(13);
        now = goal;
      });
    });
    expect(dealDayClock(1, minutesAt(1), createRng(3)).pace).toBeLessThan(
      dealDayClock(9, minutesAt(9), createRng(3)).pace,
    );
  });

  it('rests the hands on the nearest step, over midnight too', () => {
    expect(restAt(8 * 60 + 22, 15)).toBe(8 * 60 + 15);
    expect(restAt(8 * 60 + 23, 15)).toBe(8 * 60 + 30);
    expect(restAt(24 * 60 - 2, 5)).toBe(0);
    expect(restAt(-20, 60)).toBe(0);
  });

  it('tells the wrong half of the day from a wrong time', () => {
    expect(readHands(17 * 60, 17 * 60)).toBe('right');
    expect(readHands(5 * 60, 17 * 60)).toBe('half');
    expect(readHands(18 * 60, 17 * 60)).toBe('wrong');
  });

  it('parts the day', () => {
    const at = (hour: number) => partOfDay(hour * 60);
    expect([0, 4.9, 5, 10.9, 11, 16.9, 17, 22.9, 23].map(at)).toEqual([
      'night',
      'night',
      'morning',
      'morning',
      'day',
      'day',
      'evening',
      'evening',
      'night',
    ]);
  });

  it('shows the day from dawn, the small hours last', () => {
    const at = (id: DayClock['events'][number]['id'], hour: number) => ({ id, at: hour * 60 });
    const day = [at('bat', 0), at('owl', 22), at('rooster', 5), at('soup', 12)];
    expect(inDayOrder(day).map((event) => event.id)).toEqual(['rooster', 'soup', 'owl', 'bat']);
  });

  it('gives stars for a stop near the time, and none past half an hour', () => {
    const goal = 9 * 60;
    const stars = (off: number) => judgeStop(goal + off, goal);
    expect(stars(0)).toEqual({ off: 0, stars: 3 });
    expect(stars(-7)).toEqual({ off: -7, stars: 3 });
    expect(stars(8).stars).toBe(2);
    expect(stars(-15).stars).toBe(2);
    expect(stars(30).stars).toBe(1);
    expect(stars(31).stars).toBe(0);
    // The dial does not show which half of the day it is.
    expect(stars(12 * 60 + 5)).toEqual({ off: 5, stars: 3 });
    expect(judgeStop(5, 24 * 60 - 5)).toEqual({ off: 10, stars: 2 });
  });
});

describe('a day told by the time between its things', () => {
  it.each([
    [13, 'later'],
    [17, 'earlier'],
  ] as const)(
    'goes through the day at level %i, each thing %s than the one before',
    (level, from) => {
      for (let seed = 1; seed <= 200; seed++) {
        const problem = dealDayClock(level, minutesAt(level), createRng(seed));
        expect(problem.from).toBe(from);
        const times = [problem.start, ...problem.events.map(({ at }) => at)];
        if (from === 'earlier') times.reverse();
        times.slice(1).forEach((at, i) => {
          const { hours, minutes } = timeBetween(times[i]!, at);
          expect(hours * 60 + minutes).toBeGreaterThan(0);
          expect(hours).toBeLessThan(20);
          expect(dayTime(times[i]! + hours * 60 + minutes)).toBe(at);
        });
        const [start, first] = [problem.start, problem.events[0]!.at];
        const gap = from === 'later' ? timeBetween(start, first) : timeBetween(first, start);
        expect(gap.minutes).not.toBe(0);
        expect(gap.hours).toBeLessThan(4);
      }
    },
  );
});

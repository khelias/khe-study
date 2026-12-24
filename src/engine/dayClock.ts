/**
 * Päev kellaga: a day in the wood set by the hands of a clock, and then a clock to stop in time.
 * Pure and without words. A time is minutes since midnight; the dial shows it twice a day.
 */
import type { RngFunction } from '../types/game';
import { getRandom, randomInt, shuffle } from './rng';
import { ROUND_LIVES } from './round';

export type DayEventId =
  'rooster' | 'duck' | 'soup' | 'train' | 'frog' | 'bear' | 'owl' | 'bat' | 'hedgehog';

/** Between which hours a thing of the wood makes sense; past 24 is the small hours. */
const EVENTS: readonly { id: DayEventId; from: number; to: number }[] = [
  { id: 'rooster', from: 5, to: 7 },
  { id: 'duck', from: 8, to: 10 },
  { id: 'soup', from: 11, to: 13 },
  { id: 'train', from: 14, to: 16 },
  { id: 'frog', from: 15, to: 18 },
  { id: 'bear', from: 19, to: 21 },
  { id: 'owl', from: 21, to: 23 },
  { id: 'bat', from: 23, to: 25 },
  { id: 'hedgehog', from: 22, to: 25 },
];

/** How a time is said: in words, as a dial with its part of the day, or as a day of 24 hours. */
export type TimeStyle = 'words' | 'dial' | 'day';

/** Hours and minutes from one time of a day to a later one. */
export const timeBetween = (from: number, to: number) => {
  const minutes = dayTime(to - from);
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
};

interface PackTimes {
  style: TimeStyle;
  /** The minutes of an hour the pack asks for. */
  minutes: readonly number[];
  /** How finely the hands are set. */
  step: number;
  /** A thing is said by how much later or earlier it is than the one before. */
  from?: 'later' | 'earlier';
}

export interface DayClock extends PackTimes {
  /** What the hands show when the round starts. */
  start: number;
  events: { id: DayEventId; at: number }[];
  /** Where in the hours ahead of the running clock each time to stop at lies, from 0 to 1. */
  stops: number[];
  /** Minutes of the running clock in a second. */
  pace: number;
}

export const DAY = 24 * 60;
export const DIAL = 12 * 60;
/** The day of the wood starts and ends here. */
export const DAWN = 5 * 60;

export const EVENTS_IN_DAY = 5;
export const STOPS = 3;
/** A missed one is asked anew while there are lives. */
const SPARE_STOPS = ROUND_LIVES - 1;

/** Minutes from the running clock to the next time to stop at. */
const AHEAD = { least: 150, over: 150 };

export const dayTime = (minutes: number): number => ((minutes % DAY) + DAY) % DAY;
const dialTime = (minutes: number): number => ((minutes % DIAL) + DIAL) % DIAL;

/** The times on the pack's minutes, both ends included. */
const timesBetween = (from: number, to: number, minutes: readonly number[]): number[] =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i).filter((at) =>
    minutes.includes(dayTime(at) % 60),
  );

/**
 * A time for each thing, or null when one is left without: never where the hands already are, nor
 * half a day from it, since the dial would look right before it is touched.
 */
function dealEvents(
  start: number,
  { minutes }: PackTimes,
  rng: RngFunction,
): DayClock['events'] | null {
  const events: DayClock['events'] = [];
  let before = start;
  for (const { id, from, to } of shuffle([...EVENTS], rng).slice(0, EVENTS_IN_DAY)) {
    const times = timesBetween(from * 60, to * 60, minutes)
      .map(dayTime)
      .filter((at) => dialTime(at) !== dialTime(before) && events.every((one) => one.at !== at));
    const at = getRandom(times, rng);
    if (at === null) return null;
    events.push({ id, at });
    before = at;
  }
  return events;
}

/** The things in the order of the day or from its end, and hands before the first or after the last. */
function dealApart(pack: PackTimes, rng: RngFunction): Pick<DayClock, 'start' | 'events'> {
  const way = pack.from === 'later' ? 1 : -1;
  for (;;) {
    const dealt = dealEvents(0, pack, rng);
    if (!dealt) continue;
    const events = way > 0 ? inDayOrder(dealt) : inDayOrder(dealt).reverse();
    // No whole hours from it, which would say its minutes.
    const start = restAt(events[0]!.at - way * randomInt(65, 175, rng), 15);
    if (timeBetween(start, events[0]!.at).minutes === 0) continue;
    const dials = [start, ...events.map(({ at }) => at)].map(dialTime);
    if (dials.every((dial, i) => dial !== dials[i + 1])) return { start, events };
  }
}

const rest = (level: number, rng: RngFunction): Pick<DayClock, 'stops' | 'pace'> => ({
  stops: Array.from({ length: STOPS + SPARE_STOPS }, () => rng()),
  pace: Math.min(44, 24 + 2 * level),
});

export function dealDayClock(level: number, pack: PackTimes, rng: RngFunction): DayClock {
  if (pack.from) return { ...rest(level, rng), ...pack, ...dealApart(pack, rng) };
  const start = randomInt(8, 15, rng) * 60;
  let events = dealEvents(start, pack, rng);
  while (!events) events = dealEvents(start, pack, rng);
  return { ...rest(level, rng), ...pack, start, events };
}

/** What the learner's memory calls a time the hands are set to, in either half of the day. */
export const timeName = (at: number): string => String(dialTime(at));
export const timesIn = ({ events }: Pick<DayClock, 'events'>): string[] =>
  events.map(({ at }) => timeName(at));

/** Where hands let go at `minutes` come to rest. */
export const restAt = (minutes: number, step: number): number =>
  dayTime(Math.round(minutes / step) * step);

/** `half` is the right place of the hands in the wrong half of the day. */
export function readHands(minutes: number, goal: number): 'right' | 'half' | 'wrong' {
  if (dayTime(minutes) === dayTime(goal)) return 'right';
  return dialTime(minutes) === dialTime(goal) ? 'half' : 'wrong';
}

export const sameHour = (a: number, b: number): boolean =>
  Math.floor(dayTime(a) / 60) === Math.floor(dayTime(b) / 60);

export type DayPart = 'night' | 'morning' | 'day' | 'evening';

export function partOfDay(minutes: number): DayPart {
  const hour = dayTime(minutes) / 60;
  if (hour < 5 || hour >= 23) return 'night';
  if (hour < 11) return 'morning';
  return hour < 17 ? 'day' : 'evening';
}

/** The things of the day from dawn to dawn, as the film shows them. */
export const inDayOrder = (events: DayClock['events']): DayClock['events'] =>
  [...events].sort((a, b) => dayTime(a.at - DAWN) - dayTime(b.at - DAWN));

/** The next time to stop at, on the pack's minutes and far enough ahead of `now` to get ready. */
export function stopGoal(clock: DayClock, asked: number, now: number): number {
  const from = Math.round(now) + AHEAD.least;
  const times = timesBetween(from, from + AHEAD.over, clock.minutes);
  const at = Math.floor((clock.stops[asked % clock.stops.length] ?? 0) * times.length);
  return dayTime(times[at] ?? from);
}

export interface Stopped {
  /** Minutes off, over 0 when the clock was stopped too late. */
  off: number;
  /** Three for the nearest, none for one that costs a life. */
  stars: 0 | 1 | 2 | 3;
}

export function judgeStop(minutes: number, goal: number): Stopped {
  const ahead = dialTime(minutes - goal);
  const off = Math.round(ahead > DIAL / 2 ? ahead - DIAL : ahead);
  const miss = Math.abs(off);
  return { off, stars: miss <= 7 ? 3 : miss <= 15 ? 2 : miss <= 30 ? 1 : 0 };
}

import { partOfDay, timeBetween, type TimeStyle } from '../../engine/dayClock';
import type { Translations } from '../../i18n';

const digits = (hour: number, minute: number) => `${hour}:${String(minute).padStart(2, '0')}`;

/**
 * A time as a child reads it: "pool seitse", "6:30" or "18:30". Words count the way each language
 * does: Estonian toward the next hour, English from the current one, both "quarter to" the next.
 */
export function sayTime(minutes: number, style: TimeStyle, t: Translations): string {
  const hour = Math.floor(minutes / 60) % 24;
  const minute = Math.round(minutes) % 60;
  if (style === 'day') return digits(hour, minute);
  const { hours, oClock, quarterPast, halfPast, quarterTo } = t.games.time_match;
  const template = { 0: oClock, 15: quarterPast, 30: halfPast, 45: quarterTo }[minute];
  if (style === 'dial' || !template) return digits(hour % 12 || 12, minute);
  return template
    .replace('{hour}', hours[hour % 12] ?? '')
    .replace('{nextHour}', hours[(hour + 1) % 12] ?? '');
}

/** "kell pool seitse hommikul"; on a clock of 24 hours the part of the day needs no words. */
export const sayWhen = (minutes: number, style: TimeStyle, t: Translations): string => {
  const { at, atPart, parts } = t.games.time_match;
  return (style === 'day' ? at : atPart)
    .replace('{time}', sayTime(minutes, style, t))
    .replace('{part}', parts[partOfDay(minutes)]);
};

/** "Kell oli 14:00. Rong sõidab üle silla 2 h 35 min pärast.": `event` by the time from `before`. */
export function sayApart(
  event: string,
  before: number,
  at: number,
  way: 'later' | 'earlier',
  t: Translations,
): string {
  const { hours, minutes } = way === 'later' ? timeBetween(before, at) : timeBetween(at, before);
  const time = [hours && `${hours}\u00a0h`, minutes && `${minutes}\u00a0min`]
    .filter(Boolean)
    .join(' ');
  return t.games.time_match[way]
    .replace('{before}', sayTime(before, 'day', t))
    .replace('{event}', event)
    .replace('{time}', time);
}

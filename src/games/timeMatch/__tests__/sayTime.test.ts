import { describe, expect, it } from 'vitest';
import type { Translations } from '../../../i18n';
import { en as enLocale } from '../../../i18n/locales/en';
import { et } from '../../../i18n/locales/et';
import { sayTime, sayWhen } from '../sayTime';

const en = enLocale as unknown as Translations;
const at = (hour: number, minute = 0) => hour * 60 + minute;

describe('sayTime', () => {
  it.each([
    [at(3), 'kolm', 'three o’clock'],
    [at(15, 30), 'pool neli', 'half past three'],
    [at(3, 15), 'veerand neli', 'quarter past three'],
    [at(3, 45), 'kolmveerand neli', 'quarter to four'],
    [at(12), 'kaksteist', 'twelve o’clock'],
    [at(23, 30), 'pool kaksteist', 'half past eleven'],
    [at(0, 45), 'kolmveerand üks', 'quarter to one'],
  ])('reads %i minutes as each language does', (minutes, estonian, english) => {
    expect(sayTime(minutes, 'words', et)).toBe(estonian);
    expect(sayTime(minutes, 'words', en)).toBe(english);
  });

  it('writes a 12-hour face and a day of 24 hours', () => {
    expect(sayTime(at(18, 5), 'dial', et)).toBe('6:05');
    expect(sayTime(at(0, 10), 'dial', et)).toBe('12:10');
    expect(sayTime(at(18, 5), 'day', et)).toBe('18:05');
    expect(sayTime(at(0, 10), 'day', et)).toBe('0:10');
  });

  it('names the part of the day, but not where the hour tells it', () => {
    expect(sayWhen(at(6, 30), 'words', et)).toBe('kell pool seitse hommikul');
    expect(sayWhen(at(23), 'dial', et)).toBe('kell 11:00 öösel');
    expect(sayWhen(at(19, 30), 'words', en)).toBe('at half past seven in the evening');
    expect(sayWhen(at(19, 30), 'day', et)).toBe('kell 19:30');
  });
});

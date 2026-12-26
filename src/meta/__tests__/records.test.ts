import { describe, expect, it } from 'vitest';
import { normalizeRecords, NO_RECORDS, shownRecord, withRecord } from '../records';

describe('records', () => {
  it('are kept when better, for a race in each of its games', () => {
    const one = withRecord(NO_RECORDS, 'race', 'sums_10', 22);
    expect(withRecord(one, 'race', 'sums_10', 21)).toBe(one);
    expect(withRecord(one, 'race', 'sums_20', 9)).toEqual({
      'race:sums_10': 22,
      'race:sums_20': 9,
    });
    expect(withRecord(one, 'echo', 'pattern', 5)).toEqual({ 'race:sums_10': 22, echo: 5 });
  });

  it('say that they were broken and what they were, also after a lost round', () => {
    for (const reached of [true, false])
      expect(shownRecord('snake', 23, { before: 19, made: 23 }, reached)).toEqual({
        kind: 'snake',
        value: 23,
        broken: true,
        before: 19,
      });
    expect(shownRecord('snake', 7, { before: 0, made: 7 }, true)).toMatchObject({
      broken: true,
      before: null,
    });
  });

  it('say what they are when they held, but not after a lost round', () => {
    expect(shownRecord('snake', 19, { before: 19, made: 19 }, true)).toMatchObject({
      value: 19,
      broken: false,
    });
    expect(shownRecord('snake', 19, { before: 19, made: 12 }, false)).toBeNull();
    expect(shownRecord('echo', 0, { before: 0, made: null }, true)).toBeNull();
  });

  it('are not this round’s when another one made more while it was left', () => {
    expect(shownRecord('echo', 9, { before: 4, made: 6 }, true)).toMatchObject({
      value: 9,
      broken: false,
    });
  });

  it('start empty from anything malformed', () => {
    for (const broken of [undefined, null, 7, 'x']) expect(normalizeRecords(broken)).toEqual({});
    expect(normalizeRecords({ echo: 5, 'race:a': '9', b: -1, c: NaN })).toEqual({ echo: 5 });
  });
});

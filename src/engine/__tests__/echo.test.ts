import { describe, expect, it } from 'vitest';
import { ECHO_FIRST, ECHO_MOST, echoBeat, firstEcho, trainfulOf, withOneMore } from '../echo';
import { createRng } from '../rng';

describe('a song to repeat', () => {
  it('grows by one at its end, never three alike in a row', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed);
      let song = firstEcho(rng);
      expect(song).toHaveLength(ECHO_FIRST);
      while (song.length < ECHO_MOST) {
        const longer = withOneMore(song, rng);
        expect(longer.slice(0, -1)).toEqual(song);
        song = longer;
      }
      song.forEach((who, i) => {
        if (i > 1) expect(who === song[i - 1] && who === song[i - 2]).toBe(false);
      });
    }
  });

  it('goes by in trainfuls of eight, and a long one a little faster', () => {
    expect([0, 7, 8, 15, 16].map(trainfulOf)).toEqual([0, 0, 8, 8, 16]);
    expect(echoBeat(ECHO_MOST)).toBeLessThan(echoBeat(ECHO_FIRST));
    expect(echoBeat(ECHO_MOST)).toBeGreaterThanOrEqual(0.38);
  });
});

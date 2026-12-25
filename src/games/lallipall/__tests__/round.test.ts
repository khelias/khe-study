import { describe, expect, it } from 'vitest';
import { nothingMet } from '../../../engine/rested';
import { createRng } from '../../../engine/rng';
import {
  afterThrow,
  freshMatch,
  freshPlay,
  goOn,
  restedMatch,
  sideOf,
  thrownBy,
  winnerOf,
  withAgain,
  withTap,
} from '../play';
import { aimedBy, fullPull, pullOf } from '../pull';
import { dealTracks, firstOf, PLACES, TRACKS, tracksIn } from '../tracks';

describe('the page of tracks', () => {
  it('has each once, and the one from the other side brings the same golden crate', () => {
    const shown = PLACES.flatMap(tracksIn).map(({ id }) => id);
    expect(shown).toHaveLength(24);
    expect(new Set(TRACKS.map(({ id }) => firstOf(id)))).toEqual(new Set(shown));
  });
});

describe('the deal', () => {
  it('has every track of a place by its level, one place after another', () => {
    const dealt = Array.from({ length: 16 }, (_, i) =>
      dealTracks(i + 1, nothingMet(), createRng(1)),
    );
    for (const round of dealt)
      expect(round.map((id) => TRACKS.find((track) => track.id === id)?.place)).toEqual(PLACES);
    expect(new Set(dealt.flat()).size).toBe(TRACKS.length);
    expect(dealt[0]).toEqual(['bog-1', 'ice-1', 'beach-1']);
    expect(dealt[8]).toEqual(['bog-1-later', 'ice-1-later', 'beach-1-later']);
  });

  it('goes on past the last level with tracks there are', () => {
    const ids = TRACKS.map(({ id }) => id);
    for (const id of dealTracks(40, nothingMet(), createRng(2))) expect(ids).toContain(id);
  });
});

describe('a round', () => {
  const thrown = { aim: { pull: 0.5, turn: 0 }, taps: [] };

  it('goes on after a throw, until the crates or the throws are gone', () => {
    expect(afterThrow(2, 1, 3)).toBe('aim');
    expect(afterThrow(2, 3, 3)).toBe('lost');
    expect(afterThrow(0, 3, 3)).toBe('joy');
  });

  it('keeps a tap and a pull from the frog with the last throw', () => {
    expect(withTap([thrown, thrown], 40)).toEqual([thrown, { ...thrown, taps: [40] }]);
    const again = { at: 90, aim: { pull: 1, turn: 0.1 } };
    expect(withAgain([thrown, thrown], again)).toEqual([thrown, { ...thrown, again: [again] }]);
  });

  it('goes on where it was left', () => {
    const mid = { ...freshPlay(1), throws: [thrown], phase: 'fly' as const };
    expect(goOn(mid, 3)).toEqual({ ...mid, laid: 1 });
    expect(goOn({ ...mid, phase: 'hat', told: true }, 3)).toEqual(freshPlay(2, 1));
    expect(goOn({ ...mid, phase: 'lost', told: true }, 3)).toEqual(freshPlay(1, 1));
    expect(goOn({ ...mid, turn: 2, phase: 'joy', told: true }, 3).turn).toBe(2);
  });

  it('keeps the way that was shown for a track that is laid again', () => {
    const lost = { ...freshPlay(1), phase: 'lost' as const, told: true, past: true };
    expect(goOn(lost, 3).past).toBe(true);
    expect(goOn({ ...lost, phase: 'joy' }, 3).past).toBe(false);
  });

  it('for two counts what fell while nobody saw, and ends with the crates or the throws', () => {
    const two = { ...freshMatch(0), throws: [thrown, thrown], score: [3, 1] as const };
    expect(restedMatch(two, 9, 15)).toMatchObject({ score: [3, 3], phase: 'aim', left: 9 });
    expect(restedMatch(two, 0, 4).phase).toBe('end');
    expect(restedMatch({ ...two, throws: Array(6).fill(thrown) }, 11, 15).phase).toBe('end');
  });

  it('for two goes in turns, and the other begins the next game', () => {
    expect([0, 1, 2, 3].map((number) => sideOf(0, number))).toEqual([0, 1, 0, 1]);
    expect(sideOf(1, 0)).toBe(1);
    expect([thrownBy(0, 3, 0), thrownBy(0, 3, 1)]).toEqual([2, 1]);
    expect([winnerOf([4, 2]), winnerOf([2, 4]), winnerOf([3, 3])]).toEqual([0, 1, null]);
  });
});

describe('the pull', () => {
  const HEIGHT = 844;

  it('is none for a touch or a finger that goes forward', () => {
    expect(pullOf(3, 6, HEIGHT)).toBeNull();
    expect(pullOf(0, -80, HEIGHT)).toBeNull();
  });

  it('throws the other way, harder the longer it is', () => {
    expect(pullOf(-40, 60, HEIGHT)!.turn).toBeGreaterThan(0);
    expect(pullOf(0, 60, HEIGHT)!.pull).toBeLessThan(pullOf(0, 120, HEIGHT)!.pull);
    expect(pullOf(0, fullPull(HEIGHT) + 200, HEIGHT)).toEqual({ pull: 1, turn: expect.closeTo(0) });
  });

  it('goes by the arrow keys too', () => {
    expect(aimedBy('a', null)).toBeNull();
    const up = aimedBy('ArrowUp', null)!;
    expect(up.pull).toBeGreaterThan(0.5);
    expect(aimedBy('ArrowLeft', up)!.turn).toBeLessThan(0);
    expect(aimedBy('ArrowUp', { pull: 1, turn: 0 })!.pull).toBe(1);
  });
});

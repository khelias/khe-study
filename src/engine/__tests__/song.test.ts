import { describe, expect, it } from 'vitest';
import {
  heardOf,
  HEIGHTS,
  normalizeSongs,
  OWN_HEIGHT,
  pitchOf,
  rateOf,
  SHELF,
  singersOf,
  songOf,
  withoutSong,
  withSong,
  type MySong,
  type Songs,
} from '../song';
import { CARS, SINGERS } from '../songTrain';

const numbered = (n: number): MySong =>
  songOf(
    SINGERS.concat(SINGERS).slice(0, CARS),
    Array.from({ length: CARS }, (_, i) => Math.floor(n / HEIGHTS ** i) % HEIGHTS),
  );

describe('the notes', () => {
  it('are five neighbours of the C pentatonic scale, with the singer’s own in the middle', () => {
    const own = { bear: 0, frog: 4, duck: 7, owl: 9, rooster: 12, mouse: 16 };
    for (const who of SINGERS) {
      const notes = Array.from({ length: HEIGHTS }, (_, height) => pitchOf({ who, height }));
      expect(notes[OWN_HEIGHT]).toBe(own[who]);
      expect(rateOf({ who, height: OWN_HEIGHT })).toBe(1);
      for (const [i, note] of notes.entries()) {
        expect([0, 2, 4, 7, 9]).toContain(((note % 12) + 12) % 12);
        if (i > 0) expect([2, 3]).toContain(note - notes[i - 1]!);
      }
    }
    expect(rateOf({ who: 'bear', height: 4 })).toBeCloseTo(2 ** (4 / 12));
  });
});

describe('a song', () => {
  it('is heard from its first note to its last, with the rests between', () => {
    const song = songOf([null, 'bear', null, 'owl', 'bear', null, null, null]);
    expect(heardOf(song).map((note) => note?.who ?? null)).toEqual(['bear', null, 'owl', 'bear']);
    expect(singersOf(song)).toEqual(['bear', 'owl']);
    expect(heardOf(songOf(Array(CARS).fill(null)))).toEqual([]);
  });

  it('is kept once, the newest last, until the shelf is full', () => {
    let songs: Songs = [];
    for (let n = 0; n < SHELF; n++) songs = withSong(songs, numbered(n))!;
    expect(songs).toHaveLength(SHELF);
    expect(withSong(songs, numbered(SHELF))).toBeNull();
    const again = withSong(songs, numbered(0))!;
    expect(again).toHaveLength(SHELF);
    expect(again[SHELF - 1]).toEqual(numbered(0));
    expect(withoutSong(songs, songs[0]!)[0]).toEqual(numbered(1));
  });

  it('starts empty from anything malformed', () => {
    for (const broken of [undefined, null, {}, [7], [[]], [[{ who: 'cow', height: 1 }]]])
      expect(normalizeSongs(broken)).toEqual([]);
    const [song] = normalizeSongs([
      [
        { who: 'owl', height: 3 },
        { who: 'owl', height: 9 },
      ],
    ]);
    expect(song).toEqual([{ who: 'owl', height: 3 }, ...Array(CARS - 1).fill(null)]);
  });
});

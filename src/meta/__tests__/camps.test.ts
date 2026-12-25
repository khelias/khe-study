import { describe, expect, it } from 'vitest';
import {
  afterSet,
  animalsIn,
  CAMP_ANIMALS,
  CAMP_PLACES,
  campOffer,
  CAMPS,
  campsFromStickers,
  createCamps,
  isFull,
  normalizeCamps,
  pickThing,
  placeOf,
  sailOn,
  sailsTo,
  type Camps,
} from '../camps';

/** The camps after the next set, whose thing is the last of those on offer. */
const nextSet = (camps: Camps): Camps => {
  const owed = afterSet(camps, ['pattern']).camps;
  return pickThing(owed, 'mia', campOffer(owed, 'mia').slice(-1)[0]!)!;
};
const after = (sets: number): Camps => {
  let camps = createCamps();
  for (let i = 0; i < sets; i++) camps = nextSet(sailOn(camps));
  return camps;
};

describe('the camp', () => {
  it('offers nothing until a set is finished, then three things until one is picked', () => {
    expect(campOffer(createCamps(), 'mia')).toEqual([]);
    const { camps, brings } = afterSet(createCamps(), ['pattern', 'robo_path']);
    expect(brings).toBe('pick');
    const offer = campOffer(camps, 'mia');
    expect(new Set(offer).size).toBe(3);
    expect(campOffer(camps, 'mia')).toEqual(offer);
    expect(offer).not.toContain('treehouse');

    const picked = pickThing(camps, 'mia', offer[1]!)!;
    expect(picked).toMatchObject({ owed: 0, sets: 1, things: { summer: [offer[1]] } });
    const next = campOffer({ ...picked, owed: 1 }, 'mia');
    expect(next).toEqual(expect.arrayContaining([offer[0], offer[2]]));
    expect(next).not.toContain(offer[1]);
  });

  it('refuses what is not on offer', () => {
    const { camps } = afterSet(createCamps(), []);
    const offer = campOffer(camps, 'mia');
    const other = CAMPS.summer.small.find((thing) => !offer.includes(thing))!;
    expect(pickThing(camps, 'mia', other)).toBeNull();
    expect(pickThing(camps, 'mia', 'treehouse')).toBeNull();
    expect(pickThing(createCamps(), 'mia', offer[0]!)).toBeNull();
  });

  it('offers what is left near the end, and the big thing last and alone', () => {
    const sizes = Array.from(
      { length: 8 },
      (_, i) => campOffer({ ...after(i), owed: 1 }, 'mia').length,
    );
    expect(sizes).toEqual([3, 3, 3, 3, 3, 2, 1, 1]);
    expect(campOffer({ ...after(7), owed: 1 }, 'mia')).toEqual(['treehouse']);
    expect(isFull(after(7), 'summer')).toBe(false);
    expect(isFull(after(8), 'summer')).toBe(true);
  });

  it('has an animal move in with each of the first six things', () => {
    expect([0, 1, 5, 6, 8].map((n) => animalsIn(after(n), 'summer').length)).toEqual([
      0, 1, 5, 6, 6,
    ]);
    expect(animalsIn(after(8), 'summer')).toEqual(CAMP_ANIMALS);
  });

  it('is left for the next place once it is full, and nothing is picked before that', () => {
    const almost = after(7);
    expect(sailsTo(almost)).toBeNull();
    expect(sailOn(almost)).toBe(almost);
    const full = afterSet(after(8), []).camps;
    expect([placeOf(full), sailsTo(full)]).toEqual(['summer', 'autumn']);
    expect(campOffer(full, 'mia')).toEqual([]);
    const there = sailOn(full);
    expect([placeOf(there), sailsTo(there)]).toEqual(['autumn', null]);
    expect(campOffer(there, 'mia')).toHaveLength(3);
  });

  it('brings stars instead of a pick when every camp is full', () => {
    const sets = CAMP_PLACES.length * 8;
    const last = afterSet(after(sets - 1), []);
    expect(last.brings).toBe('pick');
    // One more set before the last thing is picked has no thing left for it.
    expect(afterSet(last.camps, []).brings).toBe('stars');
    const all = after(sets);
    expect(CAMP_PLACES.every((place) => isFull(all, place))).toBe(true);
    expect([placeOf(all), sailsTo(all), all.owed]).toEqual(['sea', null, 0]);
    expect(afterSet(all, [])).toMatchObject({
      brings: 'stars',
      camps: { owed: 0, sets: sets + 1 },
    });
    expect(campOffer({ ...all, owed: 1 }, 'mia')).toEqual([]);
  });

  it('remembers the order of the games, each once', () => {
    const first = afterSet(createCamps(), ['a', 'b', 'c']).camps;
    expect(afterSet(first, ['b', 'd', 'a']).camps.recent).toEqual(['c', 'b', 'd', 'a']);
  });
});

describe('stored camps', () => {
  it('come back as they were', () => {
    for (const sets of [0, 3, 8, 13, 32]) {
      const camps = after(sets);
      expect(normalizeCamps(JSON.parse(JSON.stringify(camps)))).toEqual(camps);
      expect(normalizeCamps(sailOn(camps))).toEqual(sailOn(camps));
    }
  });

  it('are whole after what is broken is left out', () => {
    expect(normalizeCamps(undefined)).toEqual(createCamps());
    expect(
      normalizeCamps({
        things: { summer: ['boat', 'boat', 'igloo', 4], winter: 'no' },
        owed: 400,
        sets: -2,
        at: 9,
        recent: ['a', 'a', 1],
      }),
    ).toEqual({
      things: { summer: ['boat'], autumn: [], winter: [], sea: [] },
      owed: 31,
      sets: 0,
      at: 0,
      recent: ['a'],
    });
  });

  it('begin with a pick for three stickers, and the big thing still to earn', () => {
    expect([0, 2, 3, 20, 21, 60].map((n) => campsFromStickers(n).owed)).toEqual([0, 0, 1, 6, 7, 7]);
  });
});

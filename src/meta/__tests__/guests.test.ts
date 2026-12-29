import { describe, expect, it } from 'vitest';
import { createCamps } from '../camps';
import {
  askOver,
  campNow,
  GUESTS,
  guestOffer,
  guestsIn,
  nextBrings,
  NO_GUESTS,
  normalizeGuests,
  type Guests,
} from '../guests';
import { everyThing } from './full';

const full = { ...createCamps(), things: everyThing, at: 3 };

describe('guests', () => {
  it('come only when every camp is full and a set was finished', () => {
    expect(guestOffer(createCamps(), { here: [], owed: 1 }, 'mia')).toEqual([]);
    expect(guestOffer(full, NO_GUESTS, 'mia')).toEqual([]);
    expect(guestOffer(full, { here: [], owed: 1 }, 'mia')).toHaveLength(3);
  });

  it('are the same three until one is asked, who then is offered no more', () => {
    const guests: Guests = { here: [], owed: 2 };
    const offer = guestOffer(full, guests, 'mia');
    expect(guestOffer(full, guests, 'mia')).toEqual(offer);
    const uninvited = GUESTS.find((guest) => !offer.includes(guest))!;
    expect(askOver(full, guests, 'mia', uninvited)).toBeNull();
    const next = askOver(full, guests, 'mia', offer[0]!)!;
    expect(next).toEqual({ here: [offer[0]], owed: 1 });
    expect(guestOffer(full, next, 'mia')).not.toContain(offer[0]);
  });

  it('fill the camps from the sea on, five in each, and then a set brings stars', () => {
    let guests = NO_GUESTS;
    const at: string[] = [];
    for (let set = 0; set < GUESTS.length; set++) {
      expect(nextBrings(full, guests)).toBe('guest');
      guests = { ...guests, owed: 1 };
      at.push(campNow(full, guests));
      guests = askOver(full, guests, 'mia', guestOffer(full, guests, 'mia')[0]!)!;
      // It is seen in the camp it came to.
      expect(campNow(full, guests)).toBe(at[set]);
      expect(guestsIn(guests, campNow(full, guests))).toContain(guests.here[set]);
    }
    expect(at.filter((_, i) => i % 5 === 0)).toEqual(['sea', 'summer', 'autumn', 'winter']);
    expect(new Set(guests.here).size).toBe(20);
    expect(nextBrings(full, guests)).toBe('stars');
    expect(campNow(full, guests)).toBe('winter');
  });

  it('wait while a camp has room for a thing', () => {
    expect(nextBrings(createCamps(), NO_GUESTS)).toBe('pick');
    expect(campNow(createCamps(), NO_GUESTS)).toBe('summer');
  });

  it('start empty from anything malformed', () => {
    for (const broken of [undefined, null, 'moose', [], { here: 'moose', owed: 'x' }])
      expect(normalizeGuests(broken)).toEqual(NO_GUESTS);
    expect(normalizeGuests({ here: ['moose', 'moose', 'dragon', 'lynx'], owed: 99 })).toEqual({
      here: ['moose', 'lynx'],
      owed: 18,
    });
  });
});

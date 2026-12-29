import { describe, expect, it } from 'vitest';
import { CAMP_ANIMALS, CAMP_PLACES, CAMPS, createCamps, type CampThing } from '../../../meta/camps';
import { GUESTS_A_CAMP, NO_GUESTS } from '../../../meta/guests';
import { CAMP_KEEP } from '../../scenes/fit';
import { cardUrl, LEGS, mapLayer, sceneUrl, STOPS, thingLayers } from '../pictures';
import { siteOf, STANDS, wideOf } from '../sites';

describe('the camps have every picture the rules name', () => {
  it.each(CAMP_PLACES)('%s: its scene, and each thing in the camp and on its card', (place) => {
    expect(sceneUrl(place)).not.toBe('');
    for (const thing of [...CAMPS[place].small, CAMPS[place].big]) {
      const { shade, parts } = thingLayers(place, thing);
      expect(cardUrl(place, thing), thing).not.toBe('');
      expect(parts.length, thing).toBeGreaterThan(0);
      for (const { url, box } of [shade, ...parts]) {
        expect(url, thing).not.toBe('');
        expect(box.width * box.height, thing).toBeGreaterThan(0);
      }
      for (const { foot } of parts) expect(foot, thing).toBeGreaterThan(0);
    }
  });

  it.each(CAMP_PLACES)('%s: nothing a child picks is hidden by the panel', (place) => {
    for (const thing of [...CAMPS[place].small, CAMPS[place].big]) {
      for (const { box } of thingLayers(place, thing).parts) {
        expect(box.top + box.height, thing).toBeLessThanOrEqual(CAMP_KEEP.foot);
        expect(box.top + box.height, thing).toBeLessThanOrEqual(CAMP_KEEP.low.bottom);
      }
    }
  });

  it('one can stand between the two logs by the fire', () => {
    const [front, back] = thingLayers('summer', 'seats').parts;
    const { bear } = siteOf('summer').spots;
    expect(back!.foot).toBeLessThan(bear.y);
    expect(front!.foot).toBeGreaterThan(bear.y);
  });

  it.each(CAMP_PLACES)('%s: a spot on the site for everyone who lives there or visits', (place) => {
    const { spots } = siteOf(place);
    expect(STANDS).toHaveLength(GUESTS_A_CAMP);
    const all = [...CAMP_ANIMALS, 'squirrel' as const].map((who) => spots[who]);
    for (const { x, y } of [...all, ...STANDS]) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(780);
      // The row before them is for Lallipall, the food and the one who eats.
      expect(y).toBeLessThan(600);
    }
  });

  it('is no wider than a phone until something stands further off', () => {
    const camps = createCamps();
    expect(wideOf(camps, NO_GUESTS, 'summer')).toBe(390);
    const things = (summer: CampThing[]) => ({ ...camps, things: { ...camps.things, summer } });
    expect(wideOf(things(['seats', 'flowers']), NO_GUESTS, 'summer')).toBe(390);
    expect(wideOf(things(['telescope']), NO_GUESTS, 'summer')).toBe(780);
  });

  it('the map: each full camp, the raft and its way from each camp to the next', () => {
    for (const name of [...CAMP_PLACES, 'raft'] as const) expect(mapLayer(name).url).not.toBe('');
    expect(sceneUrl('map')).not.toBe('');
    expect(STOPS).toHaveLength(CAMP_PLACES.length);
    expect(LEGS).toHaveLength(CAMP_PLACES.length - 1);
    for (const leg of LEGS) expect(leg.length).toBeGreaterThan(1);
  });
});

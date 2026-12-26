import { describe, expect, it } from 'vitest';
import { CAMP_ANIMALS, CAMP_PLACES, CAMPS } from '../../../meta/camps';
import { CAMP_KEEP } from '../../scenes/fit';
import { cardUrl, LEGS, mapLayer, sceneUrl, SPOTS, STOPS, thingLayers } from '../pictures';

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
    expect(back!.foot).toBeLessThan(SPOTS.bear.y);
    expect(front!.foot).toBeGreaterThan(SPOTS.bear.y);
  });

  it('a spot for everyone who lives there', () => {
    for (const who of [...CAMP_ANIMALS, 'squirrel'] as const)
      expect(SPOTS[who]?.x).toBeTypeOf('number');
  });

  it('the map: each full camp, the raft and its way from each camp to the next', () => {
    for (const name of [...CAMP_PLACES, 'raft'] as const) expect(mapLayer(name).url).not.toBe('');
    expect(sceneUrl('map')).not.toBe('');
    expect(STOPS).toHaveLength(CAMP_PLACES.length);
    expect(LEGS).toHaveLength(CAMP_PLACES.length - 1);
    for (const leg of LEGS) expect(leg.length).toBeGreaterThan(1);
  });
});

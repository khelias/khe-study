import { describe, expect, it } from 'vitest';
import { animalUrl, isDrawn } from '../../../components/animals/pictures';
import { CAST } from '../cast';
import { headFor } from '../heading';
import { allUrls, flies, look } from '../pictures';

const FLIERS = CAST.map(({ id }) => id).filter(flies);

describe('one that goes', () => {
  it('flies the way it goes if it is drawn on the wing', () => {
    expect(FLIERS).toContain('jay');
    for (const id of FLIERS)
      for (const [way, name] of [
        ['left', `${id}-fly`],
        ['right', `${id}-fly-right`],
      ] as const) {
        const { url } = look(id, 'autumn', way);
        expect(isDrawn(name) && animalUrl(name)).toBe(url);
        expect(allUrls([id])).toContain(url);
      }
  });

  it('goes on its feet, or stands, if it is not', () => {
    expect(look('fox', 'autumn', 'right').url).toBe(animalUrl('fox-walk-right'));
    expect(look('hawk', 'autumn', 'right').url).toBe(animalUrl('hawk'));
  });

  it('stands when it is there', () => {
    expect(look('jay', 'autumn').url).toBe(animalUrl('jay'));
  });
});

describe('the way it looks', () => {
  /** The ways it looks as it is led from one place to the next. */
  const led = (...xs: number[]) => {
    let now = null;
    const ways = [];
    for (const [i, x] of xs.slice(1).entries()) {
      now = headFor(now, xs[i]!, x);
      ways.push(now.way);
    }
    return ways.join(' ');
  };

  it('is the way it goes', () => {
    expect(led(10, 11)).toBe('right');
    expect(led(10, 5, -40, 60, 20)).toBe('left left right left');
  });

  it('stays the same while the finger only wavers, and turns with a slow turn too', () => {
    expect(led(10, 8, 10, 8, 11)).toBe('left left left left');
    expect(led(50, 40, 43, 46, 49)).toBe('left left left right');
  });
});

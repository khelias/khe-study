import { describe, expect, it } from 'vitest';
import { SCENE } from '../../../components/scenes/fit';
import { handAngle, handUnder, layDay, lightAt, placeIn, RIM, skyAt, turned } from '../layout';
import { HAPPENINGS } from '../pictures';

const BAR = 60;
const lay = (width: number, height: number) =>
  layDay({ width, height }, { left: 0, top: BAR, width, height: height - BAR });

describe('layDay', () => {
  it.each([
    [320, 568],
    [390, 664],
    [390, 844],
    [768, 1024],
    [844, 390],
    [500, 480],
    [1024, 768],
    [1480, 924],
  ])('shows the whole clock and every happening on a %i by %i screen', (width, height) => {
    const layout = lay(width, height);
    const { dial, scene, view } = layout;
    const rim = (dial.r * RIM) / 100;
    expect(dial.x - rim).toBeGreaterThanOrEqual(0);
    expect(dial.x + rim).toBeLessThanOrEqual(width);
    expect(dial.y - rim).toBeGreaterThan(BAR);
    expect(dial.y + rim).toBeLessThanOrEqual(height);
    // The scene covers its part of the screen.
    expect(scene.x).toBeLessThanOrEqual(0);
    expect(scene.y).toBeLessThanOrEqual(0);
    expect(scene.x + SCENE.width * scene.scale).toBeGreaterThanOrEqual(width);
    expect(scene.y + SCENE.height * scene.scale).toBeGreaterThanOrEqual(view.height - 0.01);
    for (const { at } of Object.values(HAPPENINGS)) {
      const { x, y } = placeIn(layout, at);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(view.height < height ? width : dial.x - rim);
      expect(y).toBeGreaterThan(BAR + 20);
      expect(y).toBeLessThan(view.height);
    }
  });
});

describe('the light', () => {
  it('is dark at night, red at both ends of the day and clear at noon', () => {
    expect(lightAt(0)).toMatchObject({ night: 1, stars: 1, dusk: 0, lamps: 1, sun: null });
    expect(lightAt(12 * 60)).toMatchObject({ night: 0, stars: 0, dusk: 0, moon: null });
    expect(lightAt(6.4 * 60).dusk).toBeCloseTo(1);
    expect(lightAt(18.8 * 60).dusk).toBeCloseTo(1);
    // The film counts on past midnight.
    expect(lightAt(26 * 60)).toEqual(lightAt(2 * 60));
  });

  it('takes the sun over the sky from left to right, highest in the middle', () => {
    const layout = lay(390, 844);
    const [morning, noon, evening] = [0.1, 0.5, 0.9].map((share) => skyAt(layout, share));
    expect(morning!.x).toBeLessThan(noon!.x);
    expect(noon!.x).toBeLessThan(evening!.x);
    expect(noon!.y).toBeLessThan(morning!.y);
  });
});

describe('the hands', () => {
  it('stand where a clock has them', () => {
    expect(handAngle(6 * 60 + 30, 'hour')).toBe(195);
    expect(handAngle(18 * 60 + 30, 'hour')).toBe(195);
    expect(handAngle(18 * 60 + 30, 'minute')).toBe(180);
  });

  it('are told apart by where the finger is', () => {
    const three = 3 * 60;
    expect(handUnder({ x: 0.1, y: 0 }, three)).toBe('hour');
    expect(handUnder({ x: 0.5, y: 0 }, three)).toBe('hour');
    expect(handUnder({ x: 0, y: -0.5 }, three)).toBe('minute');
    expect(handUnder({ x: 0.9, y: 0 }, three)).toBe('minute');
  });

  it('move the clock both ways, also past twelve', () => {
    expect(turned('minute', 90, 180)).toBeCloseTo(15);
    expect(turned('minute', -170, 170)).toBeCloseTo(-20 / 6);
    expect(turned('hour', 350, 20)).toBeCloseTo(60);
  });
});

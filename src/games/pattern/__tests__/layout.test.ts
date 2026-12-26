import { describe, expect, it } from 'vitest';
import { HEIGHTS } from '../../../engine/song';
import { CARS, SINGERS, type Singer } from '../../../engine/songTrain';
import {
  behind,
  BESIDE,
  carAt,
  eased,
  laySingers,
  layTrain,
  LOOPS,
  onRails,
  RAILS,
  FAMILY_SIZES,
  familyFoot,
  streakFoot,
  wayOf,
  type TrainLayout,
} from '../layout';

const BAR = 60;
const lay = (width: number, height: number) =>
  layTrain({ width, height }, { left: 0, top: BAR, width, height: height - BAR });
const SCREENS = [
  [320, 460],
  [360, 480],
  [450, 500],
  [320, 568],
  [390, 664],
  [390, 844],
  [700, 690],
  [760, 800],
  [800, 780],
  [820, 1180],
  [873, 820],
  [844, 390],
  [1024, 768],
  [1480, 924],
] as const;
const parkOf = ({ loop }: TrainLayout) => RAILS[loop].park;
const cars = (layout: TrainLayout) =>
  Array.from({ length: CARS }, (_, i) => onRails(layout, behind(layout, parkOf(layout), i)));

type Box = [left: number, right: number, top: number, bottom: number];
/** An animal without its shadow, in units from where it stands; one on the train looks either way. */
const BODIES: Record<Singer, Box> = {
  bear: [-26, 24, -85, 4],
  frog: [-29, 24, -48, 5],
  duck: [-40, 37, -61, -1],
  owl: [-22, 22, -71, 5],
  rooster: [-32, 44, -76, 1],
  mouse: [-20, 30, -57, 2],
};
const boxAt = ([left, right, top, bottom]: Box, x: number, y: number, size: number): Box => [
  x + left * size,
  x + right * size,
  y + top * size,
  y + bottom * size,
];
/** How far apart two boxes are; under 0, how deep one is in the other. */
const between = (a: Box, b: Box) => Math.max(a[0] - b[1], b[0] - a[1], a[2] - b[3], b[2] - a[3]);

describe('the song train on a screen', () => {
  it('draws one of a family the smaller, the higher it sings', () => {
    expect(FAMILY_SIZES).toHaveLength(HEIGHTS);
    expect([...FAMILY_SIZES].sort((a, b) => b - a)).toEqual([...FAMILY_SIZES]);
    expect(new Set(FAMILY_SIZES).size).toBe(HEIGHTS);
  });

  it.each(SCREENS)(
    'has the line of right answers beside its riders on a %i by %i screen',
    (w, h) => {
      const layout = lay(w, h);
      const safe = { left: 0, top: BAR, width: w, height: h - BAR };
      for (const [foot, scale] of [
        [streakFoot, 1],
        [familyFoot, FAMILY_SIZES[0]],
      ] as const) {
        const top = BAR + 4 + foot(safe, { width: w, height: h });
        const line: Box = [w / 2 - 65, w / 2 + 65, top, top + 24];
        for (const { x, y } of cars(layout))
          for (const who of SINGERS)
            expect(
              between(line, boxAt(BODIES[who], x, y, layout.size * scale)),
              who,
            ).toBeGreaterThan(0);
      }
    },
  );

  it.each(SCREENS)('shows the whole train on a %i by %i screen', (w, h) => {
    const layout = lay(w, h);
    const { ring, back, loop, size, low, middle, words } = layout;
    const { left, top, width } = back ?? ring;
    expect(left).toBeLessThanOrEqual(0.5);
    expect(left + width).toBeGreaterThanOrEqual(w - 0.5);
    expect(top).toBeLessThanOrEqual(0.5);
    expect(top + (width * LOOPS[loop].height) / LOOPS[loop].width).toBeGreaterThanOrEqual(h - 0.5);
    for (const { x, y } of [...cars(layout), onRails(layout, parkOf(layout))]) {
      expect(x - 38 * size).toBeGreaterThanOrEqual(0);
      expect(x + 38 * size).toBeLessThanOrEqual(w);
      expect(y + 20 * size).toBeLessThanOrEqual(h);
      // On a low screen the bar may touch a singer's ears, never its car.
      expect(y - (low ? 40 : 90) * size).toBeGreaterThan(BAR - 8);
    }
    const far = middle.y - LOOPS[loop].b * size;
    if (low) expect(words.top).toBeGreaterThan(far + 14 * size);
    else expect(words.top + 44).toBeLessThan(far - 60 * size);
  });

  it.each(SCREENS)('keeps cars, singers and buttons clear on a %i by %i screen', (w, h) => {
    const layout = lay(w, h);
    const { size, buttons, low, words } = layout;
    const all = cars(layout);
    all.forEach((one, i) => {
      for (const other of all.slice(0, i)) {
        expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(70 * size);
      }
    });
    const [wide, high] = low ? [BESIDE, 108] : [Math.min(w, 260), 56];
    for (const { x, y } of all) {
      const aside = Math.abs(x - buttons.x) - wide / 2 - 30 * size;
      const under = Math.abs(y - 20 * size - buttons.y) - high / 2 - 30 * size;
      expect(Math.max(aside, under)).toBeGreaterThan(-4);
    }
    expect(buttons.y + high / 2).toBeLessThanOrEqual(h);
    for (const count of [2, 3, 4, 6]) {
      const cells = laySingers(layout, count);
      expect(cells).toHaveLength(count);
      cells.forEach(({ x, y, d }, i) => {
        expect(d).toBeGreaterThanOrEqual(44);
        if (low) {
          expect(x + d / 2).toBeLessThanOrEqual(buttons.x - wide / 2 + 1);
          expect(y - d / 2).toBeGreaterThanOrEqual(words.top + 34);
        }
        for (const other of cells.slice(0, i)) {
          expect(Math.hypot(x - other.x, y - other.y)).toBeGreaterThanOrEqual(d - 0.01);
        }
      });
    }
  });

  it.each(SCREENS)('keeps singers to pick off those on the train on a %i by %i screen', (w, h) => {
    const layout = lay(w, h);
    const { size } = layout;
    // The boxes' corners are empty, so they may meet a little.
    const near = Math.max(5, 6 * size);
    const riders = cars(layout).flatMap(({ x, y }) =>
      SINGERS.flatMap((who) => {
        const [left, right, top] = BODIES[who];
        return [
          boxAt([left, right, top, 0], x, y - 20 * size, 0.92 * size),
          boxAt([-right, -left, top, 0], x, y - 20 * size, 0.92 * size),
        ];
      }),
    );
    for (const count of [2, 3, 4, 6]) {
      laySingers(layout, count).forEach(({ x, y, d }, i) => {
        // All six stand in their own order; fewer may be any of them.
        for (const who of count === SINGERS.length ? [SINGERS[i]!] : SINGERS) {
          const stands = boxAt(BODIES[who], x, y + 0.4 * d, d / 100);
          const nearest = Math.min(...riders.map((rider) => between(stands, rider)));
          expect(nearest, `${who}, one of ${count}`).toBeGreaterThan(-near);
        }
      });
    }
  });

  it('goes round and comes back, and shows of each piece the side that is seen', () => {
    const layout = lay(390, 844);
    const { park, round } = RAILS[layout.loop];
    const [there, back] = [onRails(layout, park), onRails(layout, park + round)];
    expect(back.x).toBeCloseTo(there.x);
    expect(back.y).toBeCloseTo(there.y);
    expect(wayOf(0, 48)).toBe(0);
    expect(wayOf(-Math.PI / 24, 48)).toBe(47);
    expect(wayOf(Math.PI, 24)).toBe(0);
    expect([0, 0.15, 0.5, 0.85, 1].map(eased)).toEqual([
      0,
      expect.closeTo(0.088, 2),
      expect.closeTo(0.5),
      expect.closeTo(0.912, 2),
      1,
    ]);
  });

  it('finds the car a singer was dropped on, and none in the middle', () => {
    const layout = lay(1024, 768);
    const { x, y } = onRails(layout, behind(layout, parkOf(layout), 3));
    expect(carAt(layout, x + 10, y - 30)).toBe(3);
    expect(carAt(layout, layout.middle.x, layout.middle.y)).toBeNull();
  });
});

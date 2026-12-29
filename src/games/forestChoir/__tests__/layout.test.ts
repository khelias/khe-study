import { describe, expect, it } from 'vitest';
import { askedIn, dealChoir, SPOTS } from '../../../engine/forestChoir';
import { nothingMet } from '../../../engine/rested';
import { createRng } from '../../../engine/rng';
import { forestIn, MONTHS, perchesUp } from '../cast';
import places from '../art/places.json';
import { layChoir, seated } from '../layout';

const BAR = 60;
const SCREENS = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [844, 390],
  [820, 1180],
  [1180, 820],
  [1480, 924],
] as const;

const nights = [1, 5, 9, 13].flatMap((level) =>
  MONTHS.flatMap((month) =>
    Array.from({ length: 15 }, (_, seed) =>
      dealChoir(level, forestIn(month), nothingMet(), createRng(seed * 7 + month)),
    ),
  ),
);

describe.each(SCREENS)('the clearing on %i by %i', (width, height) => {
  const safe = { left: 0, top: BAR, width, height: height - BAR };

  it('has room for everyone who comes, birds up in the trees', () => {
    for (const tasks of nights) {
      const guests = askedIn(tasks);
      const layout = layChoir({ width, height }, safe, guests);
      const seats = seated(layout, guests);
      for (const [i, one] of seats.entries()) {
        expect(one.x).toBeGreaterThan(12);
        expect(one.x).toBeLessThan(width - 12);
        expect(one.y).toBeLessThan(height);
        if (one.aloft) expect(perchesUp(guests[i]!)).toBe(true);
        for (const other of seats.slice(i + 1))
          expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(28);
      }
      const birds = guests.filter(perchesUp).length;
      expect(seats.filter(({ aloft }) => aloft)).toHaveLength(
        Math.min(birds, layout.perches.length),
      );
    }
  });

  it('hides nobody behind the words, and no two in one place', () => {
    for (const tasks of nights) {
      const layout = layChoir({ width, height }, safe, askedIn(tasks));
      const seats = seated(layout, askedIn(tasks));
      for (const { shapes } of tasks) {
        const there = shapes.map(({ spot }) => layout.spots[spot]!);
        for (const [i, one] of there.entries()) {
          expect(one.y - 30 * one.size).toBeGreaterThan(layout.words - 25);
          for (const other of [...there.slice(i + 1), ...seats.filter(({ aloft }) => aloft)])
            expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(20);
        }
      }
    }
  });
});

it('hides them where the pictures have their places', () => {
  for (const { spots } of [places.tall, places.wide])
    expect(spots.map(({ haunt }) => haunt)).toEqual(SPOTS);
});

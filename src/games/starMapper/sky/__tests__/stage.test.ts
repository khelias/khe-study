import { describe, expect, it } from 'vitest';
import '../../../../curriculum';
import { getPackItems } from '../../../../curriculum';
import { ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK } from '../../../../curriculum/packs/astronomy/visibleFromEstonia';
import type { Constellation } from '../../../../types/game';
import points from '../../../../../art/stars.json';
import { isUp } from '../../generator';
import { figureFrame, figurePicture } from '../../pictures';
import { noteFor, noteGap } from '../../useStars';
import { eveningHour, estonianLocalToUtc } from '../astro';
import { skyFigure } from '../figure';
import { applySimilarity, fitSimilarity } from '../frame';
import {
  awayFrom,
  fitInto,
  HOME_WITHIN,
  homeOf,
  layStage,
  onStage,
  pickAt,
  turned,
  turnOf,
  wayTo,
  type Stage,
} from '../stage';

const UTC = eveningHour(estonianLocalToUtc(2026, 12, 24, 12));
const UP = getPackItems<Constellation>(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id).filter((c) =>
  isUp(c, UTC),
);
const EASY = UP.filter(({ difficulty }) => difficulty === 'easy');
const FIGURES = UP.map((one) => skyFigure(one, UTC));
const STAGES = [
  [320, 568],
  [390, 664],
  [844, 390],
  [1480, 924],
].map(([width = 0, height = 0]) => layStage(width, height, 60));

const drag = (stage: Stage, id: string, from: number) => {
  const figure = FIGURES.find((one) => one.id === id)!;
  let camera = turned(homeOf(figure, stage), from, -20);
  let drags = 0;
  while (awayFrom(camera, figure) > HOME_WITHIN && drags < 12) {
    const [x, y] = wayTo(camera, figure);
    const reach = Math.min(stage.width, stage.height) * 0.7;
    // A finger lets go when the stars are there.
    for (let i = 0; i < 20 && awayFrom(camera, figure) > HOME_WITHIN; i++) {
      const { yaw, pitch } = turnOf(camera, (-x * reach) / 20, (-y * reach) / 20, stage);
      camera = turned(camera, yaw, pitch);
    }
    drags += 1;
  }
  return drags;
};

describe('the stage', () => {
  it('lets every figure be brought home in a few drags on every screen', () => {
    for (const stage of STAGES)
      for (const { id } of EASY) {
        expect(drag(stage, id, 70), `${id} at ${stage.width}`).toBeLessThan(8);
        expect(drag(stage, id, -70), `${id} at ${stage.width}`).toBeLessThan(8);
      }
  });

  it('shows a figure at home whole, under the bar, and as large as a hand', () => {
    for (const stage of STAGES)
      for (const { id } of EASY) {
        const figure = FIGURES.find((one) => one.id === id)!;
        const at = onStage(homeOf(figure, stage), stage);
        const xs = figure.stars.map((star) => at(star).x);
        const ys = figure.stars.map((star) => at(star).y);
        expect(Math.min(...xs), id).toBeGreaterThan(0);
        expect(Math.max(...xs), id).toBeLessThan(stage.width);
        expect(Math.min(...ys), id).toBeGreaterThan(stage.top);
        expect(Math.max(...ys), id).toBeLessThan(stage.height);
      }
  });

  it('keeps the whole picture of a figure on a phone, in every season', () => {
    const stage = layStage(390, 844, 60);
    const all = getPackItems<Constellation>(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id);
    const seen = new Set<string>();
    for (const month of [2, 4, 8, 10, 12]) {
      const utc = eveningHour(estonianLocalToUtc(2026, month, 24, 12));
      for (const one of all) {
        const place = figurePicture(one.id, true)?.place;
        if (!place || !isUp(one, utc)) continue;
        seen.add(one.id);
        const figure = skyFigure(one, utc);
        const at = onStage(homeOf(figure, stage), stage);
        const stars = figure.stars.map((star) => [at(star).x, at(star).y] as const);
        const onStars = fitSimilarity(figure.plane, stars);
        const [left, top, width, height] = place;
        // The middles of the sides of its box.
        for (const [x, y] of [
          [left, top + height / 2],
          [left + width, top + height / 2],
          [left + width / 2, top],
          [left + width / 2, top + height],
        ] as const) {
          const [across] = applySimilarity(onStars, [x, y]);
          expect(across, `${one.id} ${month}`).toBeGreaterThan(0);
          expect(across, `${one.id} ${month}`).toBeLessThan(stage.width);
        }
      }
    }
    expect(seen).toContain('gemini');
  });

  it('takes a finger near the asked figure for it, and one on another for that', () => {
    const stage = STAGES[1]!;
    for (const asked of FIGURES) {
      const camera = homeOf(asked, stage);
      const at = onStage(camera, stage);
      for (const star of asked.stars) {
        const { x, y } = at(star);
        expect(pickAt([x + 20, y], FIGURES, asked.id, camera, stage)?.id).toBe(asked.id);
      }
    }
    for (const other of FIGURES) {
      const camera = homeOf(other, stage);
      const { x, y } = onStage(camera, stage)(other.centre);
      const picked = pickAt([x, y], [other], 'none', camera, stage);
      expect(picked?.id).toBe(other.id);
    }
    expect(pickAt([0, 0], [], 'lyra', homeOf(FIGURES[0]!, stage), stage)).toBeNull();
  });

  it('puts a frame into a room, no larger than it may be', () => {
    const frame = [
      [0, 0],
      [100, 50],
    ] as const;
    const room = { x: 10, y: 20, width: 200, height: 200 };
    expect(frame.map(fitInto(frame, room))).toEqual([
      [10, 70],
      [210, 170],
    ]);
    expect(fitInto(frame, room, 1)([50, 25])).toEqual([110, 120]);
  });
});

describe('the pictures', () => {
  it('are drawn on the stars where the sky has them (art/stars.json)', () => {
    const drawn: Record<string, number[][]> = points;
    for (const { id } of EASY) {
      const { plane } = FIGURES.find((one) => one.id === id)!;
      expect(drawn[id]).toHaveLength(plane.length);
      plane.forEach(([x, y], i) => {
        expect(drawn[id]![i]![0]!).toBeCloseTo(x, 0);
        expect(drawn[id]![i]![1]!).toBeCloseTo(y, 0);
      });
    }
  });

  it('lie on their stars as the screen shows them', () => {
    const stage = STAGES[1]!;
    for (const { id } of EASY) {
      const figure = FIGURES.find((one) => one.id === id)!;
      const at = onStage(homeOf(figure, stage), stage);
      const seen = figure.stars.map((star) => [at(star).x, at(star).y] as const);
      const { a, b, e, f } = fitSimilarity(figure.plane, seen);
      figure.plane.forEach(([x, y], i) => {
        expect(
          Math.hypot(a * x - b * y + e - seen[i]![0], b * x + a * y + f - seen[i]![1]),
        ).toBeLessThan(12);
      });
    }
  });

  it('move, rest and blink, and stand still for whoever asks for less motion', () => {
    const frames = Array.from({ length: 340 }, (_, i) => figureFrame(i * 10, false));
    expect(new Set(frames)).toEqual(new Set([0, 1, 2, 3]));
    expect(new Set(frames.map((_, i) => figureFrame(i * 10, true)))).toEqual(new Set([0]));
  });
});

describe('the notes on the way', () => {
  it('climb and hurry as the figure nears its stars', () => {
    expect([0, 0.5, 0.99].map(noteFor)).toEqual([0, 4, 8]);
    expect(noteGap(0.1)).toBeGreaterThan(noteGap(0.9));
    expect(noteGap(1)).toBeGreaterThan(0.1);
  });
});

import { describe, expect, it } from 'vitest';
import { isLow } from '../../../components/world/fit';
import { layShips, ON_PIER, ROW, SQUARE } from '../layout';

const BAR = 60;
const screens = [
  [320, 568],
  [390, 664],
  [390, 844],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 800],
] as const;
const lay = (width: number, height: number, gridSize: number) =>
  layShips({ width, height }, { left: 0, top: BAR, width, height: height - BAR }, gridSize);

describe('layShips', () => {
  it.each(screens)('keeps the board and the pier on a %i by %i screen, apart', (width, height) => {
    for (const gridSize of [4, 5, 6, 7]) {
      const { board, pier } = lay(width, height, gridSize);
      const beside = pier.kind === 'tall';
      const right = board.left + gridSize * SQUARE * board.scale;
      const bottom = board.top + gridSize * ROW * board.scale;
      expect(board.left).toBeGreaterThan(0);
      expect(board.top).toBeGreaterThan(BAR);
      expect(right).toBeLessThanOrEqual(width);
      expect(bottom).toBeLessThanOrEqual(height);

      const { answers, answerSize } = ON_PIER[pier.kind];
      const half = (74 * answerSize) / 2;
      for (const at of answers) {
        expect(pier.left + (at.x - half) * pier.scale).toBeGreaterThanOrEqual(beside ? right : 0);
        expect(pier.left + (at.x + half) * pier.scale).toBeLessThanOrEqual(width);
        expect(pier.top + (at.y - half - 10) * pier.scale).toBeGreaterThan(beside ? BAR : bottom);
        expect(pier.top + (at.y + half - 10) * pier.scale).toBeLessThanOrEqual(height);
      }
      // A finger's room for the smallest child: the width of a square and of an answer.
      expect(SQUARE * board.scale).toBeGreaterThanOrEqual(38);
      expect(74 * answerSize * pier.scale).toBeGreaterThanOrEqual(44);
    }
  });

  it.each(screens)('covers a %i by %i screen with the lake', (width, height) => {
    const { lake } = lay(width, height, 7);
    expect(lake.left).toBeLessThanOrEqual(0);
    expect(lake.top).toBeLessThanOrEqual(0);
    expect(lake.left + 1700 * lake.scale).toBeGreaterThanOrEqual(width - 0.01);
    expect(lake.top + 1300 * lake.scale).toBeGreaterThanOrEqual(height - 0.01);
  });

  it('puts the pier beside the board only where the screen is wide', () => {
    expect(lay(390, 844, 5).pier.kind).toBe('low');
    expect(lay(1280, 800, 5).pier.kind).toBe('tall');
    expect(isLow({ width: 844, height: 330 })).toBe(true);
    expect(isLow({ width: 390, height: 600 })).toBe(false);
  });
});

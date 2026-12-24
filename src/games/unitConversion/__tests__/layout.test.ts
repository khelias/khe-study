import { describe, expect, it } from 'vitest';
import type { LoadTask, Piece } from '../../../engine/bridge';
import { createRng } from '../../../engine/rng';
import { generateUnitConversion } from '../generator';
import {
  ANIMAL,
  goersAt,
  layBridge,
  layLogPile,
  layLogs,
  layPile,
  planksOf,
  sagAt,
  sagOf,
  shareOver,
} from '../layout';

const BAR = 60;
const lay = (width: number, height: number) =>
  layBridge({ width, height }, { left: 0, top: BAR, width, height: height - BAR });
const SCREENS = [
  [320, 568],
  [390, 664],
  [390, 844],
  [820, 1180],
  [844, 390],
  [1024, 768],
  [1480, 924],
] as const;

describe('layBridge', () => {
  it.each(SCREENS)('shows the bridge, its sign and the squirrel on a %i by %i screen', (w, h) => {
    const { deck, sign, squirrel, shore, lake, way, trough } = lay(w, h);
    expect(deck.left).toBeGreaterThan(0);
    expect(deck.right).toBeLessThan(w);
    expect(deck.y + deck.thick).toBeLessThan(shore.edge);
    expect(sign.x - 75 * sign.size).toBeGreaterThanOrEqual(0);
    expect(sign.y + 67 * sign.size).toBeLessThanOrEqual(h);
    expect(squirrel.x + 25 * squirrel.size).toBeLessThanOrEqual(w);
    expect(squirrel.y - 72 * squirrel.size).toBeGreaterThan(BAR + 20);
    expect(trough.guest).toBeGreaterThan(0);
    expect(trough.y - 60 * trough.size).toBeGreaterThan(BAR + 20);
    expect(way.from).toBeGreaterThan(20);
    expect(way.out).toBeGreaterThan(w);
    expect(lake.left).toBeLessThanOrEqual(0);
    expect(lake.left + lake.width).toBeGreaterThanOrEqual(w);
  });

  it.each(SCREENS)('has room for all there is to pick on a %i by %i screen', (w, h) => {
    const { pile, sign, shore } = lay(w, h);
    for (const count of [4, 5, 6]) {
      for (const button of [false, true]) {
        const { cells, go } = layPile(pile, count, button && count < 6);
        expect(cells).toHaveLength(count);
        cells.forEach(({ x, y, d }, i) => {
          expect(d).toBeGreaterThanOrEqual(44);
          expect(x - d / 2).toBeGreaterThanOrEqual(0);
          expect(x + d / 2).toBeLessThanOrEqual(w);
          expect(y - d / 2).toBeGreaterThanOrEqual(shore.edge);
          expect(y + d / 2).toBeLessThanOrEqual(h);
          for (const other of cells.slice(0, i)) {
            expect(Math.hypot(x - other.x, y - other.y)).toBeGreaterThanOrEqual(d);
          }
        });
        if (button && count < 6) {
          const last = cells[count - 1]!;
          expect(go.left).toBeGreaterThanOrEqual(last.x + last.d / 2);
          expect(go.left + go.width).toBeLessThanOrEqual(w);
        }
      }
    }
    // On a low screen the sign stands left of them.
    if (h < 460) expect(pile.left).toBeGreaterThan(sign.x + 60 * sign.size);
  });
});

describe('the bridge on the screen', () => {
  const layout = lay(390, 844);
  const { deck } = layout;
  const herd: LoadTask = {
    kind: 'load',
    goal: 4000,
    mark: [{ count: 4, unit: 'kg' }],
    carts: false,
    pieces: [
      { who: 'rabbit', size: 3000, mark: [{ count: 3, unit: 'kg' }] },
      { who: 'owl', size: 1000, mark: [{ count: 1, unit: 'kg' }] },
    ],
  };

  it('hangs lower the more stands on it, and its planks meet', () => {
    expect(sagOf(herd, [], deck.thick)).toBe(0);
    expect(sagOf(herd, [0, 1], deck.thick)).toBeGreaterThan(sagOf(herd, [0], deck.thick));
    expect(sagAt(layout, 40, deck.left)).toBe(0);
    expect(sagAt(layout, 40, (deck.left + deck.right) / 2)).toBeCloseTo(40);
    const planks = planksOf(layout, 40);
    planks.slice(1).forEach(({ x, y }, i) => {
      const before = planks[i]!;
      expect(x).toBeCloseTo(before.x + before.width);
      expect(y).toBeCloseTo(before.y + Math.tan(before.turn) * before.width);
    });
  });

  const inMillimetres = (sizes: number[], goal: number) =>
    layLogs(
      layout,
      { goal, pieces: sizes.map((size) => ({ size, mark: [{ count: size, unit: 'mm' }] })) },
      sizes.map((_, i) => i),
      ({ size }) => `${size} mm`,
    );

  it('lays logs end to end as long as they are, and one that is far too long is cut short', () => {
    const logs = inMillimetres([3900, 50, 50, 90_000], 4000);
    expect(logs[0]!.x).toBe(deck.left);
    expect(logs[2]!.x + logs[2]!.width).toBeCloseTo(deck.right);
    expect(logs[3]!.width).toBeLessThan(1.3 * (deck.right - deck.left));
  });

  it('draws a log of a few centimetres so that it is seen, and the last one still ends at the far bank', () => {
    const logs = inMillimetres([40, 3960], 4000);
    expect(logs[0]!.width).toBeGreaterThanOrEqual(20);
    expect(logs[1]!.x + logs[1]!.width).toBeCloseTo(deck.right);
  });

  it.each([[[3900, 50, 50]], [[50, 50, 100, 3800]], [[2000, 1000, 1000]], [[100, 100, 100, 100]]])(
    'keeps the names of %j clear of each other',
    (sizes) => {
      const names = inMillimetres(sizes, 4000).map(({ name, row, text }) => ({
        row,
        left: name - text.length * 4.5,
        right: name + text.length * 4.5,
      }));
      names.forEach((one, i) => {
        for (const other of names.slice(0, i)) {
          if (other.row === one.row) expect(one.left).toBeGreaterThan(other.right);
        }
      });
    },
  );

  it('spreads a herd on the bridge, and takes the last one out of sight', () => {
    const three = { ...herd, pieces: [...herd.pieces, herd.pieces[0]!] };
    const at = (share: number) => goersAt(layout, three, [0, 1, 2], share).map(({ x }) => x);
    expect(at(0)[1]).toBeCloseTo((deck.left + deck.right) / 2);
    expect(at(1)[1]! - at(1)[0]!).toBeCloseTo(at(0)[1]! - at(0)[0]!);
    // With a cart behind it an animal is this wide.
    expect(at(1)[0]! - 0.5 * ANIMAL.carted * layout.animal * 0.86).toBeGreaterThan(390);
  });

  it('takes a traveller over the gap, and a thirsty one as far as the trough', () => {
    const task = { kind: 'gap', who: 'fox', goal: 1, mark: herd.mark, pieces: [] } as const;
    const x = (kind: 'gap' | 'trough', share: number) =>
      goersAt(layout, { ...task, kind, pieces: [] }, [], share)[0]!.x;
    expect(x('gap', 0)).toBe(layout.way.from);
    expect(x('gap', shareOver(layout))).toBeCloseTo(layout.way.over);
    expect(x('trough', 1)).toBeCloseTo(layout.trough.guest);
  });
});

describe('layLogPile', () => {
  const nameOf = ({ mark }: Piece) => mark.map(({ count, unit }) => `${count} ${unit}`).join(' ');

  it.each([...SCREENS, [667, 375]] as const)(
    'lays the logs in scale with the gap, each clear of the others, on a %i by %i screen',
    (w, h) => {
      const layout = lay(w, h);
      const span = layout.deck.right - layout.deck.left;
      for (const level of [1, 5, 9, 13, 17, 20]) {
        for (let seed = 1; seed <= 12; seed++) {
          for (const task of generateUnitConversion(level, createRng(seed)).tasks) {
            if (task.kind !== 'gap') continue;
            const cells = layLogPile(layout, task, nameOf);
            cells.forEach(({ x, y, d, width, font }, i) => {
              const what = `level ${level}, seed ${seed}, log ${i}`;
              const real = (task.pieces[i]!.size / task.goal) * span;
              if (real >= 22 && real <= span) expect(width, what).toBeCloseTo(real);
              expect(d, what).toBeGreaterThanOrEqual(h < 400 ? 24 : 42);
              expect(x - width / 2, what).toBeGreaterThanOrEqual(0);
              expect(x + width / 2, what).toBeLessThanOrEqual(w);
              expect(y + d / 2, what).toBeLessThanOrEqual(h);
              // A letter is hardly over half as wide as it is high, and there is air at both ends.
              const half = (nameOf(task.pieces[i]!).length * font! * 0.55 + 16) / 2;
              expect(x - half, what).toBeGreaterThanOrEqual(0);
              expect(x + half, what).toBeLessThanOrEqual(w);
              for (const other of cells.slice(0, i)) {
                const apart =
                  Math.abs(y - other.y) >= Math.max(d, other.d) ||
                  Math.abs(x - other.x) >= (width + other.width) / 2;
                expect(apart, what).toBe(true);
              }
            });
          }
        }
      }
    },
  );
});

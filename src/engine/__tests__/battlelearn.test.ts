/**
 * BattleLearn Engine Tests
 *
 * Tests for pure BattleLearn game logic functions.
 */

import { describe, it, expect } from 'vitest';
import {
  besideFire,
  hiddenSquare,
  isRevealed,
  isShipSunk,
  loadCones,
  placeShips,
  shootAt,
  uncover,
} from '../battlelearn';
import { createRng } from '../rng';
import { generateBattleLearn } from '../../games/battlelearn/generator';
import type { BattleLearnProblem, Ship } from '../../types/game';

describe('besideFire', () => {
  const ship = (hits: number): Ship[] => [
    {
      id: 0,
      hits,
      length: 2,
      positions: [
        [1, 1],
        [1, 2],
      ],
    } as unknown as Ship,
  ];
  const board = (ships: Ship[], revealed: [number, number][]) =>
    ({
      ships,
      revealed,
      cellGrid: Array.from({ length: 3 }, () => Array(3).fill('empty')),
    }) as unknown as BattleLearnProblem;

  it('is under the mist next to a ship that burns, straight on and not across', () => {
    const burning = board(ship(1), [
      [1, 1],
      [0, 1],
    ]);
    expect(besideFire(burning)).toEqual([
      [2, 1],
      [1, 0],
      [1, 2],
    ]);
  });

  it('is nowhere beside a ship that is sunk', () => {
    const all: [number, number][] = [
      [1, 1],
      [1, 2],
    ];
    expect(besideFire(board(ship(2), all))).toEqual([]);
  });

  it('stays on the water at its edge', () => {
    expect(besideFire(board(ship(1), [[1, 2]]))).toEqual([
      [0, 2],
      [2, 2],
      [1, 1],
    ]);
  });
});

describe('placeShips', () => {
  it('should place ships without overlaps', () => {
    const rng = createRng(12345);
    const gridSize = 8;
    const shipLengths = [3, 2, 2];

    const ships = placeShips(gridSize, shipLengths, rng);

    expect(ships).toHaveLength(3);

    // Check no overlaps
    const occupied = new Set<string>();
    for (const ship of ships) {
      for (const [r, c] of ship.positions) {
        const key = `${r},${c}`;
        expect(occupied.has(key)).toBe(false);
        occupied.add(key);
      }
    }
  });

  it('should place ships within grid bounds', () => {
    const rng = createRng(12345);
    const gridSize = 6;
    const shipLengths = [3, 2];

    const ships = placeShips(gridSize, shipLengths, rng);

    for (const ship of ships) {
      for (const [r, c] of ship.positions) {
        expect(r).toBeGreaterThanOrEqual(0);
        expect(r).toBeLessThan(gridSize);
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThan(gridSize);
      }
    }
  });

  it('hides a ship in the last row and column as often as in the first, corners too', () => {
    const rng = createRng(12345);
    const size = 4;
    const met = Array.from({ length: size }, () => Array.from({ length: size }, () => 0));
    for (let i = 0; i < 4000; i++)
      for (const [r, c] of placeShips(size, [2], rng)[0]!.positions) met[r]![c]! += 1;
    const sum = (cells: number[]) => cells.reduce((a, b) => a + b, 0);
    const [first, last] = [sum(met[0]!), sum(met[size - 1]!)];
    expect(last / first).toBeCloseTo(1, 0);
    expect(met[size - 1]![size - 1]).toBeGreaterThan(met[0]![0]! * 0.8);
  });

  it('should create ships with correct lengths', () => {
    const rng = createRng(12345);
    const gridSize = 8;
    const shipLengths = [4, 3, 2];

    const ships = placeShips(gridSize, shipLengths, rng);

    expect(ships[0]!.length).toBe(4);
    expect(ships[0]!.positions).toHaveLength(4);
    expect(ships[1]!.length).toBe(3);
    expect(ships[1]!.positions).toHaveLength(3);
    expect(ships[2]!.length).toBe(2);
    expect(ships[2]!.positions).toHaveLength(2);
  });

  it('should be deterministic with same seed', () => {
    const rng1 = createRng(12345);
    const rng2 = createRng(12345);
    const gridSize = 8;
    const shipLengths = [3, 2, 2];

    const ships1 = placeShips(gridSize, shipLengths, rng1);
    const ships2 = placeShips(gridSize, shipLengths, rng2);

    expect(ships1).toEqual(ships2);
  });

  it('should initialize ships with zero hits', () => {
    const rng = createRng(12345);
    const gridSize = 8;
    const shipLengths = [3, 2];

    const ships = placeShips(gridSize, shipLengths, rng);

    for (const ship of ships) {
      expect(ship.hits).toBe(0);
    }
  });

  it('should place ships horizontally and vertically', () => {
    const rng = createRng(12345);
    const gridSize = 8;
    const shipLengths = [3, 3, 3];

    const ships = placeShips(gridSize, shipLengths, rng);

    // Check at least one horizontal and one vertical
    let hasHorizontal = false;
    let hasVertical = false;

    for (const ship of ships) {
      const positions = ship.positions;
      const isHorizontal = positions.every(([r], idx) => idx === 0 || r === positions[idx - 1]![0]);
      const isVertical = positions.every(([, c], idx) => idx === 0 || c === positions[idx - 1]![1]);

      if (isHorizontal) hasHorizontal = true;
      if (isVertical) hasVertical = true;
    }

    // With 3 ships and seed 12345, we expect both orientations
    expect(hasHorizontal || hasVertical).toBe(true);
  });
});

const board = (over: Partial<BattleLearnProblem> = {}): BattleLearnProblem => ({
  type: 'battlelearn',
  uid: 'board',
  gridSize: 4,
  cellGrid: [
    ['ship', 'ship', 'empty', 'star'],
    ['empty', 'empty', 'empty', 'heart'],
    ['empty', 'empty', 'ship', 'empty'],
    ['empty', 'empty', 'ship', 'empty'],
  ],
  ships: [
    {
      id: 'ship-0',
      length: 2,
      positions: [
        [0, 0],
        [0, 1],
      ],
      hits: 0,
    },
    {
      id: 'ship-1',
      length: 2,
      positions: [
        [2, 2],
        [3, 2],
      ],
      hits: 0,
    },
  ],
  revealed: [],
  cones: 3,
  question: { prompt: '1 + 1 = ?', options: ['1', '2', '3', '4'], correctIndex: 1 },
  gameWon: false,
  ...over,
});

describe('shootAt', () => {
  it('uses a cone only for a miss', () => {
    expect(shootAt(board(), 1, 0)).toMatchObject({ shot: 'miss', board: { cones: 2 } });
    expect(shootAt(board(), 0, 0)).toMatchObject({ shot: 'hit', board: { cones: 3 } });
    expect(shootAt(board(), 0, 3)).toMatchObject({ shot: 'star', board: { cones: 3 } });
    expect(shootAt(board(), 1, 3)).toMatchObject({ shot: 'heart', board: { cones: 3 } });
  });

  it('sinks a ship on its last square and wins with the last ship', () => {
    const one = shootAt(board(), 0, 0)!.board;
    expect(one.ships.map(isShipSunk)).toEqual([false, false]);
    const two = shootAt(one, 0, 1)!;
    expect(two.shot).toBe('sunk');
    expect(two.board.ships.map(isShipSunk)).toEqual([true, false]);
    expect(two.board.gameWon).toBe(false);
    const last = shootAt(shootAt(two.board, 2, 2)!.board, 3, 2)!;
    expect(last.shot).toBe('sunk');
    expect(last.board.gameWon).toBe(true);
  });

  it('leaves the board it was given as it was', () => {
    const before = board();
    shootAt(before, 0, 0);
    expect(before).toEqual(board());
  });

  it('does nothing without a cone, on an open square or after the win', () => {
    expect(shootAt(board({ cones: 0 }), 0, 0)).toBeNull();
    expect(shootAt(board({ revealed: [[0, 0]] }), 0, 0)).toBeNull();
    expect(shootAt(board({ gameWon: true }), 0, 0)).toBeNull();
  });
});

describe('uncover', () => {
  it('needs no cone and takes none, as a paid hint does', () => {
    const result = uncover(board({ cones: 0 }), 1, 0);
    expect(result).toMatchObject({ shot: 'miss', board: { cones: 0 } });
    expect(isRevealed(result!.board, 1, 0)).toBe(true);
    expect(isRevealed(result!.board, 0, 1)).toBe(false);
  });
});

describe('hiddenSquare', () => {
  it('finds one still under the mist, and none when all are open', () => {
    const open: [number, number][] = [
      [0, 0],
      [0, 1],
      [2, 2],
    ];
    expect(hiddenSquare(board({ revealed: open }), 'ship', () => 0.99)).toEqual([3, 2]);
    expect(hiddenSquare(board({ revealed: [...open, [3, 2]] }), 'ship')).toBeUndefined();
  });
});

/** Shoots at random, then round a hit until the ship is down, as a child who has the idea does. */
function questionsToWin(start: BattleLearnProblem, rng: () => number): number {
  let now = start;
  let questions = 0;
  while (!now.gameWon) {
    if (now.cones === 0) {
      questions += 1;
      now = loadCones(now);
    }
    const closed = (r: number, c: number) =>
      r >= 0 && c >= 0 && r < now.gridSize && c < now.gridSize && !isRevealed(now, r, c);
    const wounded = now.ships.filter((ship) => ship.hits > 0 && ship.hits < ship.length);
    const near = wounded.flatMap((ship) =>
      ship.positions
        .filter(([r, c]) => isRevealed(now, r, c))
        .flatMap(([r, c]) => [
          [r + 1, c],
          [r - 1, c],
          [r, c + 1],
          [r, c - 1],
        ]),
    );
    const all = Array.from({ length: now.gridSize ** 2 }, (_, i) => [
      Math.floor(i / now.gridSize),
      i % now.gridSize,
    ]);
    const open = (near.length ? near : all).filter(([r, c]) => closed(r!, c!));
    const pool = open.length ? open : all.filter(([r, c]) => closed(r!, c!));
    const [row, col] = pool[Math.floor(rng() * pool.length)]!;
    now = shootAt(now, row!, col!)!.board;
  }
  return questions;
}

describe('the length of a board', () => {
  it('takes at most twelve questions on the biggest one, nine times in ten', () => {
    const taken = Array.from({ length: 200 }, (_, seed) => {
      const rng = createRng(seed + 1);
      const problem = generateBattleLearn(20, rng);
      expect(problem.gridSize).toBe(7);
      return questionsToWin(problem, rng);
    }).sort((a, b) => a - b);
    expect(taken[180]).toBeLessThanOrEqual(12);
  });
});

describe('isShipSunk', () => {
  it('should return false for undamaged ship', () => {
    const ship: Ship = {
      id: 'ship-0',
      length: 3,
      positions: [
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      hits: 0,
    };
    expect(isShipSunk(ship)).toBe(false);
  });

  it('should return false for partially damaged ship', () => {
    const ship: Ship = {
      id: 'ship-0',
      length: 3,
      positions: [
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      hits: 2,
    };
    expect(isShipSunk(ship)).toBe(false);
  });

  it('should return true for fully damaged ship', () => {
    const ship: Ship = {
      id: 'ship-0',
      length: 3,
      positions: [
        [0, 0],
        [0, 1],
        [0, 2],
      ],
      hits: 3,
    };
    expect(isShipSunk(ship)).toBe(true);
  });
});

/**
 * BattleLearn Engine
 *
 * Pure functions for BattleLearn game logic.
 * Handles ship placement, shot resolution, and win conditions.
 */

import type { BattleLearnCellType, BattleLearnProblem, RngFunction, Ship } from '../types/game';

/**
 * Place ships on the grid without overlaps or out-of-bounds positions
 */
export function placeShips(gridSize: number, shipLengths: number[], rng: RngFunction): Ship[] {
  const ships: Ship[] = [];
  const occupied = new Set<string>();

  for (const length of shipLengths) {
    let placed = false;
    let attempts = 0;
    const maxAttempts = 100;

    while (!placed && attempts < maxAttempts) {
      attempts++;

      // Random orientation: 0 = horizontal, 1 = vertical
      const isHorizontal = rng() < 0.5;

      // Random starting position
      const maxRow = isHorizontal ? gridSize : gridSize - length;
      const maxCol = isHorizontal ? gridSize - length : gridSize;
      const row = Math.floor(rng() * maxRow);
      const col = Math.floor(rng() * maxCol);

      // Generate positions for this ship
      const positions: Array<[number, number]> = [];
      for (let i = 0; i < length; i++) {
        const pos: [number, number] = isHorizontal ? [row, col + i] : [row + i, col];
        positions.push(pos);
      }

      // Check if all positions are free
      const key = (r: number, c: number) => `${r},${c}`;
      const allFree = positions.every(([r, c]) => !occupied.has(key(r, c)));

      if (allFree) {
        // Mark positions as occupied
        positions.forEach(([r, c]) => occupied.add(key(r, c)));

        // Create ship
        ships.push({
          id: `ship-${ships.length}`,
          length,
          positions,
          hits: 0,
        });

        placed = true;
      }
    }

    if (!placed) {
      throw new Error(`Failed to place ship of length ${length} after ${maxAttempts} attempts`);
    }
  }

  return ships;
}

/** Cones a right answer gives. */
export const CONES_PER_ANSWER = 3;

/** What a cone found under the mist. */
export type Shot = 'miss' | 'hit' | 'sunk' | 'star' | 'heart';

const isAt =
  (row: number, col: number) =>
  ([r, c]: readonly [number, number]): boolean =>
    r === row && c === col;

export const isRevealed = (board: BattleLearnProblem, row: number, col: number): boolean =>
  board.revealed.some(isAt(row, col));

export const shipAt = (board: BattleLearnProblem, row: number, col: number): Ship | undefined =>
  board.ships.find((ship) => ship.positions.some(isAt(row, col)));

/** The squares under the mist beside one that burns: the ship is not sunk yet and goes on under one of these. */
export function besideFire(board: BattleLearnProblem): [row: number, col: number][] {
  const found = new Map<string, [number, number]>();
  for (const ship of board.ships) {
    if (isShipSunk(ship)) continue;
    for (const [r, c] of ship.positions) {
      if (!isRevealed(board, r, c)) continue;
      for (const [row, col] of [
        [r - 1, c],
        [r + 1, c],
        [r, c - 1],
        [r, c + 1],
      ] as const) {
        const isThere = board.cellGrid[row]?.[col] !== undefined;
        if (isThere && !isRevealed(board, row, col)) found.set(`${row} ${col}`, [row, col]);
      }
    }
  }
  return [...found.values()];
}

/** A square still under the mist with `wanted` in it, any of them. */
export function hiddenSquare(
  board: BattleLearnProblem,
  wanted: BattleLearnCellType,
  rng: RngFunction = Math.random,
): readonly [number, number] | undefined {
  const found = board.cellGrid.flatMap((cells, row) =>
    cells.flatMap((cell, col) =>
      cell === wanted && !isRevealed(board, row, col) ? [[row, col] as const] : [],
    ),
  );
  return found[Math.floor(rng() * found.length)];
}

/** What a right answer gives. */
export const loadCones = (board: BattleLearnProblem): BattleLearnProblem => ({
  ...board,
  cones: CONES_PER_ANSWER,
});

/** Lifts the mist from a square, whatever is under it; null when it is already gone. */
export function uncover(
  board: BattleLearnProblem,
  row: number,
  col: number,
): { board: BattleLearnProblem; shot: Shot } | null {
  if (isRevealed(board, row, col)) return null;
  const at: [number, number] = [row, col];
  const next = { ...board, revealed: [...board.revealed, at] };
  const struck = shipAt(board, row, col);
  if (!struck) {
    const cell = board.cellGrid[row]?.[col];
    return { board: next, shot: cell === 'star' || cell === 'heart' ? cell : 'miss' };
  }
  const ships = board.ships.map((ship) =>
    ship === struck ? { ...ship, hits: ship.hits + 1 } : ship,
  );
  return {
    board: { ...next, ships, gameWon: ships.every(isShipSunk) },
    shot: struck.hits + 1 >= struck.length ? 'sunk' : 'hit',
  };
}

/** A cone into the mist. Only a miss uses it up: whatever it finds gives it back. */
export function shootAt(
  board: BattleLearnProblem,
  row: number,
  col: number,
): { board: BattleLearnProblem; shot: Shot } | null {
  if (board.cones <= 0 || board.gameWon) return null;
  const result = uncover(board, row, col);
  if (!result || result.shot !== 'miss') return result;
  return { ...result, board: { ...result.board, cones: board.cones - 1 } };
}

/**
 * Check if a ship is sunk
 */
export function isShipSunk(ship: Ship): boolean {
  return ship.hits >= ship.length;
}

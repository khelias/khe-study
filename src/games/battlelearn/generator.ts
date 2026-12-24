import { getPackItems } from '../../curriculum';
import {
  MATH_BATTLELEARN_PACK,
  getBattleLearnCellDistribution,
  getBattleLearnProfileStage,
  type BattleLearnCurriculumItem,
} from '../../curriculum/packs/math/battlelearn';
import { getTrackLevel } from '../../curriculum/levelLadder';
import { placeShips } from '../../engine/battlelearn';
import { nothingMet } from '../../engine/rested';
import { uid } from '../../engine/rng';
import type {
  BattleLearnProblem,
  BattleLearnCellType,
  GeneratorContext,
  RngFunction,
} from '../../types/game';
import { dealQuestion, layQuestion } from './questions';

/**
 * battlelearn generator. Mechanic: a right answer gives cones to shoot into the
 * mist, where ships are hidden on a grid. Difficulty (grid size, ship lengths, cell
 * distribution, question stage) comes from the bound curriculum pack; the
 * default pack can be overridden per binding via context.contentPackId.
 */
export function generateBattleLearn(
  level: number,
  rng: RngFunction = Math.random,
  { contentPackId, rested = nothingMet() }: GeneratorContext = {},
): BattleLearnProblem {
  const curriculumItems = getPackItems<BattleLearnCurriculumItem>(
    contentPackId ?? MATH_BATTLELEARN_PACK.id,
  );
  const { track, stageLevel } = getTrackLevel(level);
  const profileStage = getBattleLearnProfileStage(curriculumItems, track, stageLevel);
  const cellDistribution = getBattleLearnCellDistribution(curriculumItems);
  const gridSize = profileStage.gridSize;
  const shipLengths = [...profileStage.shipLengths];

  function buildBattleLearnCellGrid(
    size: number,
    shipList: { positions: Array<[number, number]> }[],
    rngFn: RngFunction,
  ): BattleLearnCellType[][] {
    const grid: BattleLearnCellType[][] = Array.from({ length: size }, () =>
      Array.from({ length: size }, (): BattleLearnCellType => 'empty'),
    );
    const shipSet = new Set<string>();
    for (const ship of shipList) {
      for (const [r, c] of ship.positions) {
        shipSet.add(`${r},${c}`);
      }
    }
    const nonShipCells: [number, number][] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (shipSet.has(`${r},${c}`)) {
          grid[r]![c] = 'ship';
        } else {
          nonShipCells.push([r, c]);
        }
      }
    }
    for (const [r, c] of nonShipCells) {
      const roll = rngFn();
      let sum = 0;
      let cellType: Exclude<BattleLearnCellType, 'ship'> = 'empty';
      for (const entry of cellDistribution.weights) {
        sum += entry.weight;
        if (roll < sum) {
          cellType = entry.cell;
          break;
        }
      }
      grid[r]![c] = cellType;
    }
    return grid;
  }

  const ships = placeShips(gridSize, shipLengths, rng);
  const cellGrid = buildBattleLearnCellGrid(gridSize, ships, rng);
  const question = layQuestion(
    dealQuestion(curriculumItems, 'initial', level, rng, gridSize, rested),
    gridSize,
    rng,
  );
  return {
    type: 'battlelearn',
    uid: uid(rng),
    gridSize,
    cellGrid,
    ships,
    revealed: [],
    cones: 0,
    question,
    gameWon: false,
  };
}

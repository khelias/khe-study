import { describe, expect, it } from 'vitest';
import type { RoboCard, RoboTask, RoboWay } from '../../types/game';
import { runCards, solve } from '../roboRun';

const task = (more: Partial<RoboTask> = {}): RoboTask => ({
  kind: 'go',
  width: 4,
  height: 4,
  start: { x: 0, y: 0 },
  facing: 1,
  goal: { x: 3, y: 0 },
  stones: [],
  ice: [],
  nuts: [],
  key: null,
  gate: null,
  turns: false,
  numbers: true,
  laps: 1,
  cards: [],
  faults: 0,
  slots: 6,
  answer: [],
  ...more,
});
const go = (way: RoboWay, steps = 1): RoboCard => ({ kind: 'go', way, steps });

describe('the robot', () => {
  it('goes as the cards say and stops at its charger', () => {
    const run = runCards(task(), [go(0, 5)]);
    expect(run).toMatchObject({ how: 'home', end: { cell: { x: 3, y: 0 } } });
    expect(run.moves).toHaveLength(3);
  });

  it('bumps into a boulder, the edge and a shut gate, and says at which card', () => {
    const boulder = task({ stones: [{ x: 1, y: 1 }] });
    expect(runCards(boulder, [go(1), go(0)])).toMatchObject({ how: 'bump', at: 1 });
    expect(runCards(task(), [go(3)])).toMatchObject({ how: 'bump', at: 0 });
    const gate = task({ gate: { x: 1, y: 0 }, key: { x: 0, y: 1 } });
    expect(runCards(gate, [go(0, 3)]).how).toBe('bump');
    expect(runCards(gate, [go(1), go(3), go(0, 3)]).how).toBe('home');
  });

  it('is not home without every nut, and goes over the charger for them', () => {
    const nuts = task({ goal: { x: 1, y: 0 }, nuts: [{ x: 2, y: 0 }] });
    expect(runCards(nuts, [go(0)]).how).toBe('nuts');
    expect(runCards(nuts, [go(0, 2), go(2)]).how).toBe('home');
  });

  it('slides over ice until it is off it or something is in the way', () => {
    const ice = task({
      ice: [
        { x: 1, y: 0 },
        { x: 2, y: 0 },
      ],
      goal: null,
    });
    expect(runCards(ice, [go(0)]).end.cell).toEqual({ x: 3, y: 0 });
    const shut = { ...ice, stones: [{ x: 3, y: 0 }] };
    expect(runCards(shut, [go(0)])).toMatchObject({ how: 'short', end: { cell: { x: 2, y: 0 } } });
  });

  it('turns where it stands, and goes the way it looks', () => {
    const turns = task({ turns: true });
    const cards: RoboCard[] = [
      { kind: 'turn', by: -1 },
      { kind: 'ahead', steps: 3 },
    ];
    expect(runCards(turns, cards).how).toBe('home');
    expect(solve(turns)).toEqual(cards);
  });

  it('does the cards over again', () => {
    const laps = task({ laps: 3, goal: { x: 3, y: 3 } });
    expect(runCards(laps, [go(0), go(1)]).how).toBe('home');
  });

  it('finds no way where there is none', () => {
    const walled = task({
      stones: [
        { x: 1, y: 0 },
        { x: 0, y: 1 },
      ],
    });
    expect(solve(walled)).toBeNull();
  });
});

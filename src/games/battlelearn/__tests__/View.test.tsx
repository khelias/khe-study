import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BattleLearnView } from '../View';
import { generateBattleLearn } from '../generator';
import { createRng } from '../../../engine/rng';
import { createRound } from '../../../engine/round';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { playMoment, playSound } from '../../../engine/audio';
import { learnerMeta } from '../../../test/utils';
import type { BattleLearnCellType, BattleLearnProblem } from '../../../types/game';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

const START = new Date('2026-01-01T10:00:00Z').getTime();
const question = { prompt: '2 + 3 = ?', options: ['4', '5', '6', '7'], correctIndex: 1 };

/** One ship of two squares and one of each find, on the smallest board. */
const task = (over: Partial<BattleLearnProblem> = {}): BattleLearnProblem => {
  const S: BattleLearnCellType = 'ship';
  const o: BattleLearnCellType = 'empty';
  return {
    ...generateBattleLearn(1, createRng(4)),
    cellGrid: [
      [S, S, o, o],
      [o, o, 'star', o],
      [o, 'heart', o, o],
      [o, o, o, o],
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
    ],
    question,
    cones: 0,
    ...over,
  };
};

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const Game = () => {
  const problem = usePlaySessionStore((state) => state.problem) as BattleLearnProblem;
  return (
    <BattleLearnView
      problem={problem}
      onAnswer={onAnswer}
      soundEnabled
      stars={9}
      spendStars={spendStars}
    />
  );
};
const show = (problem = task()) => {
  usePlaySessionStore.getState().setProblem(problem);
  return render(<Game />);
};
const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
const answer = (i: number) => fireEvent.click(screen.getByTestId(`battlelearn-answer-${i}`));
const cell = (row: number, col: number) => screen.queryByTestId(`battlelearn-cell-${row}-${col}`);
const shoot = (row: number, col: number) => {
  fireEvent.click(cell(row, col)!);
  wait(500);
};
const board = () => usePlaySessionStore.getState().problem as BattleLearnProblem;
const status = () => screen.getByRole('status').textContent;

beforeEach(() => {
  vi.useFakeTimers({ now: START });
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
  usePlaySessionStore.setState({ round: createRound({ kind: 'board', size: 1 }) });
});
afterEach(() => vi.useRealTimers());

describe('BattleLearnView question', () => {
  it('gives three cones for a right answer and asks where to shoot', () => {
    show();
    expect(cell(3, 3)).toBeDisabled();
    answer(1);
    answer(1);
    wait(600);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false }]]);
    expect(board().cones).toBe(3);
    expect(screen.getByTestId('battlelearn-prompt').textContent).toBe('Kuhu lased?');
    expect(status()).toContain('Käbisid alles: 3');
    expect(cell(3, 3)).toBeEnabled();
    expect(screen.queryByTestId('battlelearn-answer-1')).toBeNull();
  });

  it('closes a wrong answer and counts the right one after it as shown', () => {
    show();
    answer(0);
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false);
    expect(screen.getByTestId('battlelearn-answer-0')).toBeDisabled();
    expect(status()).toContain('See ei ole õige. Proovi teist.');
    answer(0);
    expect(onAnswer).toHaveBeenCalledOnce();
    answer(1);
    wait(600);
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true });
  });

  it('starts the answer clock when the question comes, not when the shooting does', () => {
    show(task({ cones: 1 }));
    wait(30_000);
    shoot(3, 3);
    expect(usePlaySessionStore.getState().problemStartedAt).toBeGreaterThan(START + 30_000);
  });

  it('draws the ships of a counting question', () => {
    show(task({ question: { ...question, prompt: 'Mitu laeva?', shipsToCount: 5 } }));
    expect(screen.getByRole('img', { name: '5 laeva' }).querySelectorAll('img')).toHaveLength(5);
  });
});

describe('BattleLearnView shooting', () => {
  it('uses a cone only for a miss and asks again when they are gone', () => {
    show(task({ cones: 2 }));
    shoot(0, 0);
    expect(status()).toContain('A1: pihtas');
    expect(board().cones).toBe(2);
    shoot(3, 3);
    expect(status()).toContain('D4: vesi');
    expect(board().cones).toBe(1);
    shoot(3, 2);
    expect(board().cones).toBe(0);
    expect(screen.getByTestId('battlelearn-answer-0')).toBeEnabled();
    expect(onAnswer).not.toHaveBeenCalled();
    expect(vi.mocked(playMoment)).not.toHaveBeenCalledWith('wrong', true);
    expect(vi.mocked(playSound)).toHaveBeenCalledWith('splash', true);
  });

  it('burns where a ship is hit, and shows the ship only once it sinks', () => {
    const { container } = show(task({ cones: 3 }));
    const ships = () => [...container.querySelectorAll<HTMLElement>('img.ship-sunk')];
    /** Those still to be found, over the words. */
    const sought = () =>
      screen.getByTestId('world-prompt').querySelectorAll('img[src*="ship-2"]').length;
    expect(ships()).toHaveLength(0);
    const before = sought();
    shoot(0, 0);
    expect(sought()).toBe(before);
    expect(ships()).toHaveLength(0);
    expect(container.querySelectorAll('img[src*="flame"]')).toHaveLength(1);
    shoot(0, 1);
    expect(ships()).toHaveLength(1);
    expect(sought()).toBe(before - 1);
  });

  it('takes one shot at a time', () => {
    show(task({ cones: 3 }));
    fireEvent.click(cell(3, 3)!);
    fireEvent.click(cell(3, 2)!);
    wait(500);
    expect(board().revealed).toEqual([[3, 3]]);
  });

  it('confirms a won board after a beat', () => {
    show(task({ cones: 3 }));
    shoot(0, 0);
    shoot(0, 1);
    expect(status()).toContain('Kõik laevad on põhjas!');
    expect(onAnswer).not.toHaveBeenCalled();
    wait(1000);
    expect(onAnswer.mock.calls).toEqual([[true, { confirmsGameWin: true }]]);
  });

  it.each([
    ['playing', 1],
    ['lost', 0],
  ] as const)('a star in a %s round gives %i stars and keeps the cone', (roundStatus, gained) => {
    usePlaySessionStore.setState({
      round: { ...createRound({ kind: 'board', size: 1 }), status: roundStatus },
    });
    const before = learnerMeta();
    show(task({ cones: 3 }));
    shoot(1, 2);
    expect(learnerMeta().stars).toBe(before.stars + gained);
    expect(learnerMeta().stats.collectedStars).toBe(before.stats.collectedStars + gained);
    expect(board().cones).toBe(3);
  });

  it('a heart gives back a lost round life and keeps the cone', () => {
    usePlaySessionStore.getState().loseRoundLife();
    show(task({ cones: 3 }));
    shoot(2, 1);
    expect(usePlaySessionStore.getState().round?.lives).toBe(3);
    expect(board().cones).toBe(3);
  });
});

describe('BattleLearnView hints', () => {
  it('takes a wrong answer away while answering, until one is left', () => {
    show();
    expect(hintsOffered()).toEqual(['eliminate']);
    takeHint('eliminate');
    answer(
      [0, 2, 3].find((i) => !screen.getByTestId(`battlelearn-answer-${i}`).matches(':disabled'))!,
    );
    takeHint('eliminate');
    expect(hintsOffered()).toEqual([]);
    expect(screen.getByTestId('battlelearn-answer-1')).toBeEnabled();
    expect(spendStars).toHaveBeenCalledTimes(2);
  });

  it('opens a square while shooting, without a cone', () => {
    show(task({ cones: 3 }));
    expect(hintsOffered()).toEqual(['reveal_empty', 'reveal']);
    takeHint('reveal');
    expect(board()).toMatchObject({ cones: 3, revealed: [[0, expect.any(Number)]] });
    takeHint('reveal_empty');
    expect(board().revealed).toHaveLength(2);
    expect(board().cones).toBe(3);
  });
});

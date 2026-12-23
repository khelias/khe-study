import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GameHeader } from '../GameHeader';
import { createRound, type RoundState } from '../../engine/round';
import { setLocale } from '../../i18n';
import { mockMatchMedia } from '../../test/utils';

const tasks = (size: number, progress = 2, lives = 2): RoundState => ({
  ...createRound({ kind: 'tasks', size }),
  progress,
  lives,
});
const bar = (round: RoundState, gameType = 'letter_match') => (
  <GameHeader
    stars={7}
    round={round}
    gameType={gameType}
    onReturnToMenu={vi.fn()}
    onMenuClick={vi.fn()}
  />
);

describe('GameHeader', () => {
  beforeEach(() => setLocale('et'));
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('has the way home, a dot for each task, the hearts and the menu', () => {
    render(bar(tasks(5)));
    expect(screen.getByRole('button', { name: 'Tagasi menüüsse' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Seaded' })).toBeInTheDocument();
    const goal = screen.getByTestId('round-goal');
    expect(goal).toHaveTextContent('Ring 2/5');
    expect(goal.querySelectorAll('[data-dot]')).toHaveLength(5);
    expect(goal.querySelectorAll('.bg-study')).toHaveLength(2);
    expect(screen.getByTestId('round-lives')).toHaveAccessibleName('Elusid alles: 2');
  });

  it('shows a long round as a number and a strip', () => {
    render(bar(tasks(25)));
    const goal = screen.getByTestId('round-goal');
    expect(goal.querySelectorAll('.bg-study')).toHaveLength(1);
    expect(goal).toHaveTextContent('2/25');
  });

  it("shows a game's own objective in place of the round", () => {
    render(
      <GameHeader
        stars={7}
        round={tasks(1, 0)}
        gameType="battlelearn"
        sessionObjective={{ label: 'Laevu', value: '1/5', percent: 20 }}
        onReturnToMenu={vi.fn()}
        onMenuClick={vi.fn()}
      />,
    );
    const goal = screen.getByTestId('round-goal');
    expect(goal).toHaveTextContent('Laevu 1/5');
    expect(goal.querySelector('.bg-study')).toHaveStyle({ width: '20%' });
  });

  it('shows the stars where there is room, and always one place for a won star to fly to', () => {
    mockMatchMedia(false);
    const { container, unmount } = render(bar(tasks(5)));
    expect(screen.queryByRole('img', { name: 'Tähed 7' })).toBeNull();
    expect(container.querySelectorAll('[data-star-counter]')).toHaveLength(1);
    unmount();
    mockMatchMedia(true);
    const wide = render(bar(tasks(5)));
    expect(screen.getByRole('img', { name: 'Tähed 7' })).toBeInTheDocument();
    expect(wide.container.querySelectorAll('[data-star-counter]')).toHaveLength(1);
  });

  it("names the game when the raft's buoys, a clock or a single board hold the goal", () => {
    const { unmount } = render(bar(tasks(8), 'unit_conversion'));
    expect(screen.queryByTestId('round-goal')).toBeNull();
    expect(screen.getByTestId('game-bar')).toHaveTextContent('Mõõtühikud');
    unmount();
    const timed = render(bar(createRound({ kind: 'timed', size: 0 })));
    expect(screen.getByTestId('game-bar')).toHaveTextContent('Tähedetektiiv');
    expect(screen.queryByTestId('round-lives')).toBeNull();
    timed.unmount();
    render(bar(tasks(1, 0)));
    expect(screen.queryByTestId('round-goal')).toBeNull();
  });

  it('pulses the heart a wrong answer emptied and rings the last one, not a regained one', () => {
    const { rerender } = render(bar(tasks(5, 0, 2)));
    const lives = () => screen.getByTestId('round-lives');
    const states = () =>
      Array.from(lives().querySelectorAll<HTMLElement>('[data-heart]'), (h) => h.dataset.heart);
    expect(states()).toEqual(['full', 'full', 'empty']);
    expect(lives().querySelector('.heart-lost')).toBeNull();

    rerender(bar(tasks(5, 0, 1)));
    expect(states()).toEqual(['full', 'empty', 'empty']);
    expect(lives().querySelectorAll('[data-heart]')[1]).toHaveClass('heart-lost');
    expect(lives()).toHaveClass('lives-last');

    rerender(bar(tasks(5, 0, 2)));
    expect(lives().querySelector('.heart-lost')).toBeNull();
    expect(lives()).not.toHaveClass('lives-last');
  });
});

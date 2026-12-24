import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playMoment } from '../../../engine/audio';
import { setLocale } from '../../../i18n';
import { createRound, type RoundState } from '../../../engine/round';
import { useGameStore } from '../../../stores/gameStore';
import { usePlaySessionStore, type RoundResult } from '../../../stores/playSessionStore';
import { GameResultScreen } from '../GameResultScreen';
import { rivalAt } from '../../../engine/race';
import '../../../games/registrations';
import { setLearnerMeta } from '../../../test/utils';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));

function renderResultScreen() {
  return render(
    <MemoryRouter>
      <GameResultScreen />
    </MemoryRouter>,
  );
}

const result = (overrides: Partial<RoundResult> = {}): RoundResult => ({
  starsEarned: 2,
  level: 1,
  leveledUp: false,
  highestLevel: 1,
  roundsReached: 1,
  achievements: [],
  path: null,
  ...overrides,
});

function endRoundOf(
  gameType: string,
  roundResult: RoundResult,
  roundState: Partial<RoundState> = {},
) {
  usePlaySessionStore.getState().startGame(gameType);
  const round = usePlaySessionStore.getState().round;
  usePlaySessionStore.setState({
    score: 7,
    roundResult,
    gameState: 'round_over',
    round: round && { ...round, status: 'reached', ...roundState },
  });
}

describe('GameResultScreen', () => {
  beforeEach(() => {
    setLocale('et');
    usePlaySessionStore.getState().resetSessionState();
    useGameStore.setState({ soundEnabled: false });
    setLearnerMeta({ highScores: { addition_snake: 4 } });
  });
  afterEach(() => {
    vi.mocked(playMoment).mockClear();
  });

  it('shows a reached round with its stars and the rounds left to the next level', () => {
    endRoundOf('word_builder', result());

    renderResultScreen();

    expect(screen.getByRole('heading', { name: 'Ring tehtud!' })).toBeInTheDocument();
    expect(screen.getByText('Said 2 tähte')).toBeInTheDocument();
    expect(screen.getByText('Veel 2 ringi ja tuleb tase 2.')).toBeInTheDocument();
  });

  it('names a new record, and an old one that stands', () => {
    setLearnerMeta({ highScores: { word_builder: 7 } });
    endRoundOf('word_builder', result());
    const { unmount } = renderResultScreen();
    expect(screen.getByText('Uus rekord!').nextSibling).toHaveTextContent('7');
    unmount();

    setLearnerMeta({ highScores: { word_builder: 40 } });
    renderResultScreen();
    expect(screen.queryByText('Uus rekord!')).toBeNull();
    expect(screen.getByText('40')).toBeInTheDocument();
  });

  it('promises no level after a timed round, which has none', () => {
    endRoundOf('multiplication_fact_drill_1_5', result());
    renderResultScreen();
    expect(screen.getByRole('heading', { name: 'Ring tehtud!' })).toBeInTheDocument();
    expect(screen.queryByTestId('round-end-level')).toBeNull();
  });

  it('shows a level-up', () => {
    endRoundOf('word_builder', result({ leveledUp: true, highestLevel: 3, roundsReached: 0 }));

    renderResultScreen();

    expect(screen.getByText('Uus tase: 3!').closest('.level-up-moment')).not.toBeNull();
  });

  it('plays a new level in place of the usual tune, once it has settled', () => {
    endRoundOf('word_builder', result({ leveledUp: true, highestLevel: 2, roundsReached: 0 }));

    renderResultScreen();

    expect(vi.mocked(playMoment).mock.calls).toEqual([['levelUp', false, 0.5]]);
  });

  it('shows a lost round without stars', () => {
    endRoundOf('word_builder', result({ starsEarned: 0 }), { status: 'lost' });

    renderResultScreen();

    expect(screen.getByRole('heading', { name: 'Elud said otsa' })).toBeInTheDocument();
    expect(screen.queryByText(/Said .* täh/)).not.toBeInTheDocument();
  });

  it('offers the level below after a lost round, and starts it', () => {
    useGameStore.getState().recordMechanicLevelUp('balance_scale', 4);
    endRoundOf('balance_scale', result({ level: 4, highestLevel: 4 }), { status: 'lost' });
    renderResultScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Kergem: tase 3' }));
    expect(useGameStore.getState().getLevelProgress('balance_scale')).toMatchObject({
      level: 3,
      highestLevel: 4,
    });
    expect(usePlaySessionStore.getState().round?.status).toBe('playing');
  });

  it('says a lower level counts nothing', () => {
    endRoundOf('word_builder', result({ level: 1, highestLevel: 3 }));

    renderResultScreen();

    expect(screen.getByText('Selle taseme oled juba läbinud.')).toBeInTheDocument();
  });

  it("lists the round's achievements", () => {
    const achievements = [{ id: 'first_win', title: 'Esimene võit', desc: '', icon: '🏆' }];
    endRoundOf('word_builder', result({ achievements }));

    renderResultScreen();

    const row = screen.getByTestId('round-end-achievement');
    expect(row).toHaveTextContent('Esimene võit');
    expect(row).toHaveTextContent('Uus saavutus');
  });

  it('starts the next round with full lives', () => {
    endRoundOf('word_builder', result({ starsEarned: 0 }), { status: 'lost' });
    usePlaySessionStore.setState({
      round: { ...createRound({ kind: 'tasks', size: 6 }), lives: 0 },
    });

    renderResultScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Järgmine ring' }));

    const state = usePlaySessionStore.getState();
    expect(state.gameState).toBe('playing');
    expect(state.round?.lives).toBe(3);
    expect(state.score).toBe(0);
  });

  it('shows the snake round summary on a snake round', () => {
    endRoundOf('addition_snake', result());
    usePlaySessionStore.setState({
      snakeSessionStats: {
        factsAttempted: 4,
        factsCorrect: 3,
        maxStreak: 3,
        maxSnakeLength: 9,
        factHistory: {
          '8 - 3': { attempts: 2, correct: 1 },
          '2 + 2': { attempts: 2, correct: 2 },
        },
      },
    });

    renderResultScreen();

    expect(screen.getByText('Selle ringi kokkuvõte')).toBeInTheDocument();
    expect(screen.getByText('Pikim madu')).toBeInTheDocument();
    expect(screen.getByText('75%')).toBeInTheDocument();
    expect(screen.getByText('8 - 3')).toBeInTheDocument();
    expect(screen.queryByText('2 + 2')).not.toBeInTheDocument();
  });

  it('does not show the snake summary for another game', () => {
    endRoundOf('word_builder', result());

    renderResultScreen();

    expect(screen.queryByText('Selle ringi kokkuvõte')).not.toBeInTheDocument();
  });

  it('says who won a lost race, and who runs next', () => {
    endRoundOf('multiplication_fact_drill_1_5', result({ starsEarned: 0 }), {
      status: 'lost',
      answered: 8,
      correct: 6,
    });
    usePlaySessionStore.getState().noteRace({ rival: rivalAt(2), next: rivalAt(1) });

    renderResultScreen();

    expect(screen.getByRole('heading', { name: 'Jooks läbi!' })).toBeInTheDocument();
    expect(screen.getByTestId('round-end-race')).toHaveTextContent(
      'Seekord oli kiirem siil.Järgmisena jookseb sinuga part.',
    );
    expect(screen.getByText('75%')).toBeInTheDocument();
  });

  it('brings a faster rival after a won race', () => {
    endRoundOf('multiplication_fact_drill_1_5', result(), { status: 'reached' });
    usePlaySessionStore.getState().noteRace({ rival: rivalAt(8), next: rivalAt(9) });

    renderResultScreen();

    expect(screen.getByTestId('round-end-race')).toHaveTextContent(
      'Rebane tuleb tagasi, veel kiirem.',
    );
  });

  it("gives a path round's sticker and leads to the path's next round", () => {
    setLearnerMeta({
      path: {
        day: '2026-11-28',
        slots: [
          { gameId: 'word_builder', stickerId: 'fox' },
          { gameId: 'pattern', stickerId: null },
          { gameId: 'memory_math', stickerId: null },
        ],
      },
    });
    endRoundOf('word_builder', result({ path: { stickerId: 'fox', dayStreak: null } }));
    renderResultScreen();
    expect(screen.getByTestId('path-sticker')).toHaveTextContent('Uus kleeps albumisse: Rebane');
    expect(screen.getByRole('button', { name: 'Raja 2. ring' })).toBeInTheDocument();
  });

  it('finishes the day with its three stickers, the streak and the album', () => {
    setLearnerMeta({
      path: {
        day: '2026-11-28',
        slots: ['fox', 'owl', 'bear'].map((stickerId) => ({ gameId: 'word_builder', stickerId })),
      },
    });
    endRoundOf('word_builder', result({ path: { stickerId: 'bear', dayStreak: 4 } }));
    renderResultScreen();
    expect(screen.getByRole('heading', { name: 'Tänane rada tehtud!' })).toBeInTheDocument();
    expect(screen.getByTestId('path-day-streak')).toHaveTextContent('4 päeva järjest');
    expect(screen.getByRole('button', { name: 'Vaata albumit' })).toBeInTheDocument();
  });
});

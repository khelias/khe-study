import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playMoment } from '../../../engine/audio';
import { setLocale } from '../../../i18n';
import { createRound, type RoundState } from '../../../engine/round';
import { useGameStore } from '../../../stores/gameStore';
import { usePlaySessionStore, type RoundResult } from '../../../stores/playSessionStore';
import { GameResultScreen } from '../GameResultScreen';
import { MOST_BEADS } from '../../../engine/snakeMeadow';
import { rivalAt } from '../../../engine/race';
import '../../../games/registrations';
import { setLearner, setLearnerMeta } from '../../../test/utils';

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
  record: null,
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

    expect(screen.getByRole('heading', { name: 'Tehtud!' })).toBeInTheDocument();
    expect(screen.getByText('Said 2 tähte')).toBeInTheDocument();
    expect(screen.getByText('Veel 2 mängu ja jõuad 2. tasemele.')).toBeInTheDocument();
    expect(screen.getByTestId('level-way')).toHaveAttribute('data-reached', '1');
    expect(screen.getByTestId('level-way')).toHaveTextContent('2');
  });

  it('tells of the path alone after a game with its own ladder', () => {
    endRoundOf('lallipall', result({ path: { brings: null }, level: 3 }));
    setLearnerMeta({
      path: {
        day: '2026-12-29',
        slots: ['lallipall', 'pattern', 'robo_path'].map((gameId, i) => ({
          gameId,
          done: i === 0,
        })),
      },
    });
    renderResultScreen();
    expect(screen.getByTestId('path-progress')).toBeInTheDocument();
    for (const id of ['round-stars', 'round-end-level', 'round-end-easier'])
      expect(screen.queryByTestId(id)).toBeNull();
  });

  it('has Lallipall come and be glad at a reached round, and sit by quietly at a lost one', () => {
    const him = () => document.querySelector<HTMLElement>('[data-lallipall]')?.dataset.lallipall;
    endRoundOf('word_builder', result());
    const { unmount } = renderResultScreen();
    expect(him()).toBe('arrives');
    unmount();
    endRoundOf('word_builder', result({ starsEarned: 0 }), { status: 'lost' });
    renderResultScreen();
    expect(him()).toBe('sorry');
  });

  it('shows the basket with what somebody in the camp eats, after a reached round only', () => {
    const basket = () => screen.queryByTestId('food-basket');
    setLearner({ food: ['berries'] });
    endRoundOf('word_builder', result());
    const { unmount } = renderResultScreen();
    expect(basket()).not.toBeNull();
    unmount();
    endRoundOf('word_builder', result({ starsEarned: 0 }), { status: 'lost' });
    const lost = renderResultScreen();
    expect(basket()).toBeNull();
    lost.unmount();
    // Nobody there eats it.
    setLearner({ food: ['fish'] });
    endRoundOf('word_builder', result());
    renderResultScreen();
    expect(basket()).toBeNull();
    setLearner({ food: [] });
  });

  it('draws no way to a level that has just come, is passed, or after a lost round', () => {
    for (const [made, state] of [
      [result({ leveledUp: true, highestLevel: 2, roundsReached: 0 }), {}],
      [result({ highestLevel: 5 }), {}],
      [result({ starsEarned: 0 }), { status: 'lost' }],
    ] as const) {
      endRoundOf('word_builder', made, state);
      const { unmount } = renderResultScreen();
      expect(screen.queryByTestId('level-way')).toBeNull();
      unmount();
    }
  });

  it('says a broken record and what it was, and else what it is', () => {
    const lines = [
      ['addition_snake', 'snake', 23, 19, 'Sinu pikim madu!Enne oli 19 lüli.23'],
      ['addition_snake', 'snake', 7, null, 'Sinu pikim madu!7'],
      ['pattern', 'echo', 9, 4, 'Sinu pikim järele lauldud laul!Enne oli 4 looma.9'],
    ] as const;
    for (const [game, kind, value, before, text] of lines) {
      endRoundOf(game, result({ record: { kind, value, before, broken: true } }));
      const { unmount } = renderResultScreen();
      expect(screen.getByTestId('round-end-record').textContent).toBe(text);
      unmount();
    }
    endRoundOf(
      'addition_snake',
      result({ record: { kind: 'snake', value: 19, before: 19, broken: false } }),
    );
    const { unmount } = renderResultScreen();
    expect(screen.getByTestId('round-end-record')).toHaveTextContent('Sinu pikim madu: 19 lüli');
    unmount();
    endRoundOf('addition_snake', result());
    renderResultScreen();
    expect(screen.queryByTestId('round-end-record')).toBeNull();
  });

  it('says that a snake is as long as it gets', () => {
    endRoundOf(
      'addition_snake',
      result({ record: { kind: 'snake', value: MOST_BEADS, before: MOST_BEADS, broken: false } }),
    );
    renderResultScreen();
    expect(screen.getByTestId('round-end-record')).toHaveTextContent('Sinu madu on täispikk!');
  });

  it('has as many golden stars as lives left', () => {
    endRoundOf('word_builder', result(), { lives: 2 });
    renderResultScreen();
    expect(screen.getByTestId('round-stars')).toHaveAttribute('data-won', '2');
  });

  it('promises no level after a timed round, which has none', () => {
    endRoundOf('multiplication_fact_drill_1_5', result());
    renderResultScreen();
    expect(screen.getByRole('heading', { name: 'Tehtud!' })).toBeInTheDocument();
    expect(screen.queryByTestId('round-end-level')).toBeNull();
  });

  it('shows a level-up', () => {
    endRoundOf('word_builder', result({ leveledUp: true, highestLevel: 3, roundsReached: 0 }));

    renderResultScreen();

    expect(screen.getByText('Jõudsid 3. tasemele!').closest('.level-up-moment')).not.toBeNull();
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
    expect(screen.getByTestId('round-stars')).toHaveAttribute('data-won', '0');
    expect(screen.queryByText(/Said .* täh/)).not.toBeInTheDocument();
  });

  it('offers the level below after a lost round, and starts it', () => {
    useGameStore.getState().recordMechanicLevelUp('balance_scale', 4);
    endRoundOf('balance_scale', result({ level: 4, highestLevel: 4 }), { status: 'lost' });
    renderResultScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Proovi kergemat: 3. tase' }));
    expect(useGameStore.getState().getLevelProgress('balance_scale')).toMatchObject({
      level: 3,
      highestLevel: 4,
    });
    expect(usePlaySessionStore.getState().round?.status).toBe('playing');
  });

  it('says a lower level counts nothing', () => {
    endRoundOf('word_builder', result({ level: 1, highestLevel: 3 }));

    renderResultScreen();

    expect(screen.getByText('See tase on sul juba tehtud.')).toBeInTheDocument();
  });

  it("lists the round's achievements", () => {
    const achievements = [{ id: 'first_win', title: 'Esimene võit', desc: '', icon: '🏆' }];
    endRoundOf('word_builder', result({ achievements }));

    renderResultScreen();

    const row = screen.getByTestId('round-end-achievement');
    expect(row).toHaveTextContent('Esimene võit');
    expect(row).toHaveTextContent('Uus kleeps');
  });

  it('starts the next round with full lives', () => {
    endRoundOf('word_builder', result({ starsEarned: 0 }), { status: 'lost' });
    usePlaySessionStore.setState({
      round: { ...createRound({ kind: 'tasks', size: 6 }), lives: 0 },
    });

    renderResultScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Mängi uuesti' }));

    const state = usePlaySessionStore.getState();
    expect(state.gameState).toBe('playing');
    expect(state.round?.lives).toBe(3);
    expect(state.score).toBe(0);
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
  });

  it('brings a faster rival after a won race', () => {
    endRoundOf('multiplication_fact_drill_1_5', result(), { status: 'reached' });
    usePlaySessionStore.getState().noteRace({ rival: rivalAt(8), next: rivalAt(9) });

    renderResultScreen();

    expect(screen.getByTestId('round-end-race')).toHaveTextContent(
      'Rebane tuleb tagasi, veel kiirem.',
    );
  });

  const pathWith = (done: number) =>
    setLearnerMeta({
      path: {
        day: '2026-11-28',
        slots: ['word_builder', 'pattern', 'memory_math'].map((gameId, i) => ({
          gameId,
          done: i < done,
        })),
      },
    });
  const states = () =>
    [0, 1, 2].map((slot) => screen.getByTestId(`path-slot-${slot}`).dataset.state);

  it("ticks a path round's place and leads to the path's next round", () => {
    pathWith(1);
    endRoundOf('word_builder', result({ path: { brings: null } }));
    renderResultScreen();
    expect(states()).toEqual(['done', 'later', 'later']);
    expect(screen.getByRole('list', { name: 'Kolmest mängust on tehtud 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Järgmine mäng' })).toBeInTheDocument();
  });

  it.each([
    ['pick', 'Nüüd saad laagrisse uue asja valida!'],
    ['stars', 'Kõik laagrid on valmis, said 5 tähte!'],
  ] as const)('ends the path with all three and leads home to its %s', (brings, says) => {
    pathWith(3);
    endRoundOf('word_builder', result({ path: { brings } }));
    renderResultScreen();
    expect(screen.getByRole('heading', { name: 'Kolm mängu tehtud!' })).toBeInTheDocument();
    expect(states()).toEqual(['done', 'done', 'done']);
    expect(screen.getByTestId('path-progress')).toHaveTextContent(says);
    expect(screen.getByRole('button', { name: 'Mine laagrisse' })).toBeInTheDocument();
  });

  it('shows no path after a round of another game', () => {
    pathWith(1);
    endRoundOf('letter_match', result());
    renderResultScreen();
    expect(screen.queryByTestId('path-progress')).toBeNull();
  });
});

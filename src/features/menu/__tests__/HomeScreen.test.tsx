import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setLocale } from '../../../i18n';
import { useGameStore } from '../../../stores/gameStore';
import { HomeScreen } from '../HomeScreen';
import { localDay } from '../../../meta/path';
import { setLearnerMeta } from '../../../test/utils';

const Address = () => {
  const { pathname, search } = useLocation();
  return <p data-testid="address">{pathname + search}</p>;
};

const renderHome = () =>
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="*" element={<Address />} />
      </Routes>
    </MemoryRouter>,
  );

describe('HomeScreen', () => {
  const today = localDay(Date.now());

  beforeEach(() => {
    setLocale('et');
    useGameStore.setState({ soundEnabled: false });
    setLearnerMeta({
      stars: 12,
      path: {
        day: today,
        slots: [
          { gameId: 'balance_scale', stickerId: 'fox' },
          { gameId: 'letter_match', stickerId: null },
          { gameId: 'pattern', stickerId: null },
        ],
      },
      streak: { days: 2, lastDay: localDay(Date.now() - 86_400_000) },
      focus: null,
    });
  });

  it("stands each round's thing on its place, a done one's sticker instead", () => {
    renderHome();
    expect(screen.getByRole('heading', { name: 'Nupukas' })).toBeInTheDocument();
    expect(screen.queryByTestId('path-done')).toBeNull();
    const slots = [0, 1, 2].map((slot) => screen.getByTestId(`path-slot-${slot}`));
    expect(slots.map((slot) => slot.dataset.state)).toEqual(['done', 'next', 'later']);
    expect(slots[0]!.querySelector('[data-thing]')).toBeNull();
    expect(slots[1]!.querySelector('[data-thing="letter-match"]')).not.toBeNull();
    expect(slots[2]!.querySelector('[data-thing="pattern"]')).not.toBeNull();
  });

  it('plays the next round from its slot', () => {
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Mängi: Tähedetektiiv' }));
    expect(screen.getByTestId('address')).toHaveTextContent(/^\/games\/.+path=1/);
  });

  it('plays the next round from its thing in the scene', () => {
    renderHome();
    fireEvent.click(screen.getByTestId('path-play-1'));
    expect(screen.getByTestId('address')).toHaveTextContent(/^\/games\/.+path=1/);
  });

  it('plays a later one too, so a game that was lost does not stand in its way', () => {
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Mängi: Laulurong' }));
    expect(screen.getByTestId('address')).toHaveTextContent(/^\/games\/.+path=2/);
    cleanup();
    renderHome();
    expect(screen.queryByTestId('path-play-0')).toBeNull();
  });

  it.each([
    ['on the first day', { days: 0, lastDay: null }],
    ['after a missed day', { days: 5, lastDay: localDay(Date.now() - 3 * 86_400_000) }],
  ])('shows no streak %s', (_, streak) => {
    setLearnerMeta({ streak });
    renderHome();
    expect(screen.queryByTestId('path-streak')).toBeNull();
  });

  it('shows the streak and the stars, which open the shop', () => {
    renderHome();
    expect(screen.getByTestId('path-streak')).toHaveTextContent('2 päeva järjest');
    fireEvent.click(screen.getByRole('button', { name: 'Tähed 12, ava pood' }));
    expect(screen.getByRole('dialog', { name: 'Pood' })).toBeInTheDocument();
  });

  it('calls a learner nobody has named by the word for one', () => {
    expect(useGameStore.getState().activeLearnerProfile.displayName).toBe('Learner');
    renderHome();
    expect(screen.getByTestId('learner-chip')).toHaveTextContent('Õppija');
  });

  it('picks a new path on a new day', () => {
    setLearnerMeta({
      path: { day: '2020-01-01', slots: [{ gameId: 'pattern', stickerId: 'fox' }] },
    });
    renderHome();
    const path = useGameStore.getState().activeLearnerProfile.meta.path!;
    expect(path.day).toBe(today);
    expect(path.slots).toHaveLength(3);
    expect(screen.getByTestId('path-slot-0')).toHaveAttribute('data-state', 'next');
  });

  it('says the day is done when every round has its sticker', () => {
    setLearnerMeta({
      path: {
        day: today,
        slots: ['fox', 'owl', 'bear'].map((stickerId) => ({ gameId: 'pattern', stickerId })),
      },
    });
    renderHome();
    expect(screen.getByTestId('path-done')).toHaveTextContent('Tänane rada tehtud!');
    expect(screen.queryByRole('button', { name: /^Mängi/ })).toBeNull();
    // The middle button is the album now, and there is no other one to it.
    expect(screen.getByRole('link', { name: 'Minu album' })).toHaveClass('ui-sign-main');
    expect(screen.getByRole('link', { name: 'Vali ise' })).toBeInTheDocument();
  });

  it("names the parent's focus over the path", () => {
    setLearnerMeta({ focus: { kind: 'subject', subject: 'math' } });
    renderHome();
    expect(screen.getByTestId('path-focus')).toHaveTextContent('Täna harjutad: Matemaatika');
  });

  it('switches the learner, whose own stars it then shows', () => {
    const store = useGameStore.getState();
    const first = store.activeLearnerId;
    store.setSchoolStage(2);
    store.setActiveLearner(store.addLearner({ displayName: 'Mari', schoolStage: 2 }));
    store.setActiveLearner(first);
    renderHome();
    fireEvent.click(screen.getByTestId('learner-chip'));
    fireEvent.click(screen.getByRole('button', { name: 'Mari' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('learner-chip')).toHaveTextContent('Mari');
    expect(screen.getByRole('button', { name: 'Tähed 0, ava pood' })).toBeInTheDocument();
  });

  it('asks a learner where they go to school, once a visit', () => {
    const store = useGameStore.getState();
    store.setActiveLearner(store.addLearner({ displayName: 'Mari' }));
    renderHome();
    expect(screen.getByTestId('stage-dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '2. klass' }));
    expect(screen.queryByTestId('stage-dialog')).toBeNull();
    expect(useGameStore.getState().getLevelForGame('balance_scale')).toBe(9);
  });

  it('asks no more in this visit once the question is closed', () => {
    const store = useGameStore.getState();
    store.setActiveLearner(store.addLearner({ displayName: 'Mari' }));
    const { unmount } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Sulge' }));
    unmount();
    renderHome();
    expect(screen.queryByTestId('stage-dialog')).toBeNull();
  });
});

import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../../i18n';
import { useGameStore } from '../../../stores/gameStore';
import { HomeScreen } from '../HomeScreen';
import { localDay } from '../../../meta/path';
import { CAMPS, createCamps, type Camps } from '../../../meta/camps';
import { setCamps, setLearnerMeta } from '../../../test/utils';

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
          { gameId: 'balance_scale', done: true },
          { gameId: 'letter_match', done: false },
          { gameId: 'pattern', done: false },
        ],
      },
      focus: null,
    });
    setCamps(createCamps());
  });

  it('shows the three games under the camp, a done one ticked', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: 'Nupukas' })).toBeInTheDocument();
    const slots = [0, 1, 2].map((slot) => screen.getByTestId(`path-slot-${slot}`));
    expect(slots.map((slot) => slot.dataset.state)).toEqual(['done', 'next', 'later']);
    expect(slots[0]!.querySelector('[data-thing="balance-scale"]')).not.toBeNull();
    expect(slots[1]!.querySelector('[data-thing="letter-match"]')).not.toBeNull();
    expect(slots[2]!.querySelector('[data-thing="pattern"]')).not.toBeNull();
  });

  it('plays the next round from its slot', () => {
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Mängi: Tähedetektiiv' }));
    expect(screen.getByTestId('address')).toHaveTextContent(/^\/games\/.+path=1/);
  });

  it('plays the next round from its picture', () => {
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

  it('shows the stars, which open the shop', () => {
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Tähed 12, ava pood' }));
    expect(screen.getByRole('dialog', { name: 'Pood' })).toBeInTheDocument();
  });

  it('calls a learner nobody has named by the word for one', () => {
    expect(useGameStore.getState().activeLearnerProfile.displayName).toBe('Learner');
    renderHome();
    expect(screen.getByTestId('learner-chip')).toHaveTextContent('Õppija');
  });

  it('deals three new games when the last ones are done', () => {
    setLearnerMeta({ path: { day: '2020-01-01', slots: [{ gameId: 'pattern', done: true }] } });
    renderHome();
    const path = useGameStore.getState().activeLearnerProfile.meta.path!;
    expect(path.day).toBe(today);
    expect(path.slots).toHaveLength(3);
    expect(screen.getByTestId('path-slot-0')).toHaveAttribute('data-state', 'next');
  });

  it('keeps the open games of another day', () => {
    const slots = [{ gameId: 'pattern', done: false }];
    setLearnerMeta({ path: { day: '2020-01-01', slots } });
    renderHome();
    expect(useGameStore.getState().activeLearnerProfile.meta.path!.slots).toEqual(slots);
  });

  describe('the camp', () => {
    const things = () =>
      Array.from(document.querySelectorAll<HTMLElement>('[data-camp-thing]')).map(
        (thing) => thing.dataset.campThing,
      );
    const settle = () => act(() => void vi.advanceTimersByTime(2100));

    beforeEach(() => {
      vi.useFakeTimers();
      useGameStore.getState().setSchoolStage(2);
    });
    afterEach(() => void vi.useRealTimers());

    it('asks for one of three things, and puts it there with an animal', () => {
      setCamps({ owed: 1 });
      renderHome();
      const sheet = screen.getByRole('dialog', { name: 'Vali laagrisse!' });
      const choices = within(sheet).getAllByRole('button');
      expect(choices).toHaveLength(3);
      expect(things()).toEqual([]);
      fireEvent.click(choices[0]!);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(things()).toHaveLength(1);
      expect(document.querySelector('.camp-moves-in')).not.toBeNull();
      settle();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.querySelector('.camp-drops')).toBeNull();
    });

    it('asks again while more picks are owed, the two not taken among them', () => {
      setCamps({ owed: 2 });
      renderHome();
      const names = () =>
        within(screen.getByTestId('camp-pick'))
          .getAllByRole('button')
          .map((choice) => choice.textContent);
      const [first, ...left] = names();
      fireEvent.click(screen.getByRole('button', { name: first! }));
      settle();
      expect(names()).toHaveLength(3);
      expect(names()).toEqual(expect.arrayContaining(left));
    });

    it('sends the child to the map from a full camp, before the picks owed', () => {
      const { small, big } = CAMPS.summer;
      const full: Camps['things'] = { ...createCamps().things, summer: [...small, big] };
      setCamps({ owed: 1, things: full });
      renderHome();
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(screen.getByTestId('camp-full')).toHaveTextContent('Laager on valmis!');
      expect(screen.queryByTestId('path-tray')).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Sõida edasi' }));
      expect(screen.getByTestId('address')).toHaveTextContent('/map');
    });
  });

  it("names the parent's focus over the path", () => {
    setLearnerMeta({ focus: { kind: 'subject', subject: 'math' } });
    renderHome();
    expect(screen.getByTestId('path-focus')).toHaveTextContent('Harjutad: Matemaatika');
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

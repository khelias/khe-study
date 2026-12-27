import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../../i18n';
import { useGameStore } from '../../../stores/gameStore';
import { HomeScreen } from '../HomeScreen';
import { localDay } from '../../../meta/path';
import { CAMPS, createCamps, type Camps } from '../../../meta/camps';
import { everyThing } from '../../../meta/__tests__/full';
import { GUESTS, NO_GUESTS } from '../../../meta/guests';
import { setCamps, setLearner, setLearnerMeta } from '../../../test/utils';
import { callOut } from '../../../components/animals/voices';

vi.mock('../../../components/animals/voices', async (original) => ({
  ...(await original<object>()),
  callOut: vi.fn(() => true),
}));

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
    useGameStore.getState().setSchoolStage(2);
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
    setLearner({ songs: [], guests: NO_GUESTS });
  });

  it('shows the three games under the camp, a done one ticked', () => {
    renderHome();
    expect(screen.getByRole('heading', { name: 'Lallipall' })).toBeInTheDocument();
    const slots = [0, 1, 2].map((slot) => screen.getByTestId(`path-slot-${slot}`));
    expect(slots.map((slot) => slot.dataset.state)).toEqual(['done', 'next', 'later']);
    expect(slots[0]!.querySelector('[data-thing="balance-scale"]')).not.toBeNull();
    expect(slots[1]!.querySelector('[data-thing="letter-match"]')).not.toBeNull();
    expect(slots[2]!.querySelector('[data-thing="pattern"]')).not.toBeNull();
    expect(slots.map((slot) => slot.textContent?.replace('\u00AD', ''))).toEqual([
      'Kaaludtehtud',
      'Tähedetektiiv',
      'Laulurong',
    ]);
  });

  it.each([
    [0, 'Mängime kolm mängu, siis valid laagrisse uue asja!'],
    [1, 'Veel kaks mängu, siis saad laagrisse uue asja!'],
    [2, 'Veel üks mäng, siis saad laagrisse uue asja!'],
  ])('says what the set brings with %i of it done', (done, line) => {
    setCamps({ things: { ...createCamps().things, summer: ['seats'] } });
    const { path } = useGameStore.getState().activeLearnerProfile.meta;
    const slots = path!.slots.map((slot, index) => ({ ...slot, done: index < done }));
    setLearnerMeta({ path: { ...path!, slots } });
    renderHome();
    expect(screen.getByRole('heading', { name: line })).toBeInTheDocument();
  });

  it('has Lallipall in the camp, who jumps when he is touched', async () => {
    renderHome();
    fireEvent.click(await screen.findByRole('button', { name: 'Lallipall' }));
    expect(document.querySelector('[data-lallipall]')).toHaveAttribute('data-lallipall', 'jumps');
  });

  it('has animals who call when they are touched', () => {
    setCamps({ things: { ...createCamps().things, summer: ['seats'] } });
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Karu' }));
    expect(callOut).toHaveBeenLastCalledWith('bear', false);
    fireEvent.click(screen.getByRole('button', { name: 'Orav' }));
    expect(callOut).toHaveBeenLastCalledWith('squirrel', false);
  });

  it('says whose camp it is while nothing is in it', () => {
    setLearnerMeta({ path: null });
    renderHome();
    expect(screen.getByRole('heading', { name: 'Siin on meie laager!' })).toBeInTheDocument();
    expect(
      screen.getByText('Mängime kolm mängu, siis valid siia esimese asja!'),
    ).toBeInTheDocument();
  });

  it('asks a guest over once every camp is full, and promises the next one, not stars', () => {
    setCamps({ things: everyThing, at: 3 });
    setLearner({ guests: { here: ['moose'], owed: 1 } });
    renderHome();
    expect(screen.getByRole('heading', { name: 'Kelle kutsume külla?' })).toBeInTheDocument();
    const sheet = within(screen.getByTestId('camp-pick'));
    expect(sheet.getAllByRole('button')).toHaveLength(3);
    vi.useFakeTimers();
    fireEvent.click(sheet.getAllByRole('button')[0]!);
    act(() => void vi.advanceTimersByTime(3000));
    vi.useRealTimers();
    const { guests } = useGameStore.getState().activeLearnerProfile;
    expect(guests).toMatchObject({ here: { length: 2 }, owed: 0 });
    expect(
      screen.getByRole('heading', { name: 'Veel kaks mängu, siis kutsume kellegi külla!' }),
    ).toBeInTheDocument();
  });

  it("sings the child's newest song, and has no button for it before there is one", () => {
    renderHome();
    expect(screen.queryByRole('button', { name: 'Minu laul' })).toBeNull();
    cleanup();
    const song = [null, { who: 'owl', height: 4 }, { who: 'bear', height: 0 }] as const;
    setLearner({ songs: [[{ who: 'duck', height: 1 }], song] });
    renderHome();
    expect(screen.queryAllByTestId('choir-singer')).toHaveLength(0);
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Minu laul' }));
    expect(screen.getAllByTestId('choir-singer')).toHaveLength(2);
    act(() => void vi.advanceTimersByTime(800));
    expect(screen.getAllByTestId('choir-singer').map((one) => one.dataset.sings)).toEqual([
      'true',
      'false',
    ]);
    for (let i = 0; i < 6; i++) act(() => void vi.advanceTimersByTime(500));
    vi.useRealTimers();
    expect(screen.queryAllByTestId('choir-singer')).toHaveLength(0);
  });

  it('leads from the free place to all the games', () => {
    const { path } = useGameStore.getState().activeLearnerProfile.meta;
    const slots = path!.slots.map((slot, i) => (i === 2 ? { ...slot, free: true as const } : slot));
    setLearnerMeta({ path: { ...path!, slots } });
    renderHome();
    expect(screen.getByTestId('path-slot-2')).toHaveTextContent('Vali ise!');
    fireEvent.click(within(screen.getByTestId('path-slot-2')).getByRole('button'));
    expect(screen.getByTestId('address')).toHaveTextContent('/choose?path=2');
  });

  it('says the stars a set brings once every guest has come too', () => {
    setCamps({ things: everyThing, at: 3 });
    setLearner({ guests: { here: GUESTS, owed: 0 } });
    renderHome();
    expect(
      screen.getByRole('heading', { name: 'Veel kaks mängu, siis saad 5\u00A0tähte!' }),
    ).toBeInTheDocument();
  });

  it.each([
    ['Kõik mängud', '/choose'],
    ['Kleepsud', '/album'],
  ])('leads to %s', (name, to) => {
    renderHome();
    fireEvent.click(screen.getByRole('link', { name }));
    expect(screen.getByTestId('address')).toHaveTextContent(to);
  });

  it('plays the next game from its card', () => {
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Mängi: Tähedetektiiv' }));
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
    fireEvent.click(screen.getByRole('button', { name: 'Tähti 12, ava pood' }));
    expect(screen.getByRole('dialog', { name: 'Pood' })).toBeInTheDocument();
  });

  it('calls a learner nobody has named by the word for one', () => {
    expect(useGameStore.getState().activeLearnerProfile.displayName).toBe('Learner');
    renderHome();
    expect(screen.getByTestId('learner-chip')).toHaveTextContent('Mängija');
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
    const settle = () => act(() => void vi.advanceTimersByTime(2400));

    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => void vi.useRealTimers());

    it('asks for one of three things, and puts it there with an animal', () => {
      setCamps({ owed: 1 });
      renderHome();
      const question = screen.getByRole('heading', { name: 'Mille me laagrisse paneme?' });
      expect(question).toHaveFocus();
      const choices = within(screen.getByTestId('camp-pick')).getAllByRole('button');
      expect(choices).toHaveLength(3);
      expect(things()).toEqual([]);
      fireEvent.click(choices[0]!);
      // The panel stays as it was while the thing drops in, so the camp does not move.
      expect(choices[0]).toHaveAttribute('aria-pressed', 'true');
      for (const choice of choices) expect(choice).toBeDisabled();
      expect(things()).toHaveLength(1);
      expect(callOut).toHaveBeenLastCalledWith('bear', false);
      expect(document.querySelector('.camp-moves-in, .camp-walks-in')).not.toBeNull();
      settle();
      expect(screen.queryByTestId('camp-pick')).toBeNull();
      expect(screen.getByTestId('path-tray')).toBeInTheDocument();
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

    it.each([
      ['Laagri viimane asi!', CAMPS.summer.small.length],
      ['Mille me laagrisse paneme?', CAMPS.summer.small.length - 1],
    ])('says "%s" over the one thing left after %i', (says, count) => {
      const summer = CAMPS.summer.small.slice(0, count);
      setCamps({ owed: 1, things: { ...createCamps().things, summer } });
      renderHome();
      expect(screen.getByRole('heading', { name: says })).toBeInTheDocument();
      expect(within(screen.getByTestId('camp-pick')).getAllByRole('button')).toHaveLength(1);
    });

    it.each([
      ['a pick', 'camp-pick', createCamps().things],
      [
        'a full camp',
        'camp-full',
        { ...createCamps().things, summer: [...CAMPS.summer.small, CAMPS.summer.big] },
      ],
    ])('asks where the child goes to school before %s', (_, waiting, things) => {
      const store = useGameStore.getState();
      store.setActiveLearner(store.addLearner({ displayName: 'Uus' }));
      setCamps({ owed: 1, things });
      renderHome();
      expect(screen.getByTestId('stage-question')).toBeInTheDocument();
      expect(screen.queryByTestId(waiting)).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: '2. klassis' }));
      expect(screen.getByTestId(waiting)).toBeInTheDocument();
    });

    it('sends the child to the map from a full camp, before the picks owed', () => {
      const { small, big } = CAMPS.summer;
      const full: Camps['things'] = { ...createCamps().things, summer: [...small, big] };
      setCamps({ owed: 1, things: full });
      renderHome();
      expect(screen.queryByTestId('camp-pick')).toBeNull();
      expect(screen.getByRole('link', { name: 'Kõik mängud' })).toBeInTheDocument();
      expect(screen.getByTestId('camp-full')).toHaveTextContent(/Meie laager on valmis!.*sügis/);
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
    expect(screen.getByRole('button', { name: 'Tähti 0, ava pood' })).toBeInTheDocument();
  });

  it('asks a learner where they go to school, once a visit', () => {
    const store = useGameStore.getState();
    store.setActiveLearner(store.addLearner({ displayName: 'Mari' }));
    renderHome();
    expect(screen.getByTestId('stage-question')).toHaveTextContent('Tere! Mina olen Lallipall.');
    fireEvent.click(screen.getByRole('button', { name: '2. klassis' }));
    expect(screen.queryByTestId('stage-question')).toBeNull();
    expect(useGameStore.getState().getLevelForGame('balance_scale')).toBe(9);
  });

  it('asks no more in this visit once the question is closed', () => {
    const store = useGameStore.getState();
    store.setActiveLearner(store.addLearner({ displayName: 'Mari' }));
    const { unmount } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Sulge' }));
    unmount();
    renderHome();
    expect(screen.queryByTestId('stage-question')).toBeNull();
  });

  it('has the food a game brought, and an animal eats only what is its own', () => {
    vi.useFakeTimers();
    setCamps({ things: { ...createCamps().things, summer: ['seats', 'flowers'] } });
    setLearner({ food: ['berries', 'grass'] });
    renderHome();
    const food = () => screen.queryAllByTestId('camp-food').map((one) => one.dataset.food);
    const touch = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.getByText('Tõime süüa! Kes mida sööb?')).toBeInTheDocument();
    // One at a time, so that the camp stays clear.
    expect(food()).toEqual(['berries']);

    touch('marju');
    touch('Karu');
    expect(screen.getByText('Nämm, kui hea!')).toBeInTheDocument();
    expect(food()).toEqual([]);
    expect(useGameStore.getState().activeLearnerProfile.food).toEqual(['grass']);
    // It comes, eats, calls and goes back, each step after the other.
    for (let step = 0; step < 5; step++) act(() => void vi.advanceTimersByTime(1600));
    expect(food()).toEqual(['grass']);

    touch('rohtu');
    touch('Orav');
    expect(screen.getByText('Orav ei söö rohtu. Kes sööb?')).toBeInTheDocument();
    expect(food()).toEqual(['grass']);
    vi.useRealTimers();
  });
});

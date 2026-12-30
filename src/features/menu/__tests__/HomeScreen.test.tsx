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
import { STAGE } from '../../../learner';
import { noteWebgl } from '../../../utils/webgl';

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
      setCamps({ owed: 1, sets: 1, things });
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
    setCamps({ sets: 1 });
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: '2. klassis' }));
    expect(screen.queryByTestId('stage-question')).toBeNull();
    expect(useGameStore.getState().getLevelForGame('balance_scale')).toBe(9);
  });

  it.each([
    ['Kass', STAGE.reader],
    ['Koer', STAGE.kindergarten],
    ['Kala', STAGE.kindergarten],
    ['Ma veel ei loe', STAGE.kindergarten],
  ])('takes %s for the word KASS as what a child in the kindergarten can do', (name, stage) => {
    const store = useGameStore.getState();
    store.setActiveLearner(store.addLearner({ displayName: 'Mari' }));
    setCamps({ sets: 1 });
    renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Lasteaias' }));
    // Pressed by mistake, it leads back to the grades.
    fireEvent.click(screen.getByRole('button', { name: 'Tagasi klasside juurde' }));
    fireEvent.click(screen.getByRole('button', { name: 'Lasteaias' }));
    expect(screen.getByTestId('stage-question')).toHaveTextContent('KASS');
    fireEvent.click(screen.getByRole('button', { name }));
    expect(screen.queryByTestId('stage-question')).toBeNull();
    expect(useGameStore.getState().activeLearnerProfile.schoolStage).toBe(stage);
  });

  it('has one who is new here throw first, where there is 3D', () => {
    const store = useGameStore.getState();
    store.setActiveLearner(store.addLearner({ displayName: 'Uus' }));
    const { unmount } = renderHome();
    expect(screen.queryByTestId('stage-question')).toBeNull();
    // The question about statistics waits for home (`index.css`).
    expect(document.querySelector('[data-home-bar]')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Mängi' }));
    expect(screen.getByTestId('address')).toHaveTextContent('/games/lallipall?first');
    unmount();
    noteWebgl(false);
    renderHome();
    noteWebgl(true);
    expect(screen.getByTestId('stage-question')).toBeInTheDocument();
  });

  it('asks no more in this visit once the question is closed', () => {
    const store = useGameStore.getState();
    store.setActiveLearner(store.addLearner({ displayName: 'Mari' }));
    setCamps({ sets: 1 });
    const { unmount } = renderHome();
    fireEvent.click(screen.getByRole('button', { name: 'Sulge' }));
    unmount();
    renderHome();
    expect(screen.queryByTestId('stage-question')).toBeNull();
  });

  describe('with food from a game', () => {
    /** Each flight is over at once. */
    beforeEach(() => {
      vi.useFakeTimers();
      setLearnerMeta({ movesShown: [] });
      Element.prototype.animate = vi.fn(() => {
        const flight = { onfinish: null as (() => void) | null, cancel: vi.fn() };
        setTimeout(() => flight.onfinish?.(), 10);
        return flight as unknown as Animation;
      });
      setCamps({ things: { ...createCamps().things, summer: ['seats', 'flowers'] } });
    });
    afterEach(() => {
      vi.useRealTimers();
      Reflect.deleteProperty(Element.prototype, 'animate');
    });
    const pass = async (ms: number) => {
      await act(async () => void (await vi.advanceTimersByTimeAsync(ms)));
    };
    const basket = () => screen.queryAllByTestId('feast-food').map((one) => one.dataset.food);
    const line = () => screen.getByRole('status').textContent;
    const give = async (name: string) => {
      fireEvent.click(screen.getByRole('button', { name }));
      await pass(50);
    };
    /** It eats, and then it calls. */
    const meal = async () => {
      await pass(4000);
      await pass(1600);
    };
    const stored = () => useGameStore.getState().activeLearnerProfile.food;

    it('one at a time asks, a wrong one is shown what it wants, and then the games are back', async () => {
      setLearner({ food: ['berries', 'grass'] });
      renderHome();
      await pass(50);
      expect(screen.queryByTestId('path-tray')).toBeNull();
      expect(basket()).toEqual(['berries', 'grass']);
      expect(line()).toBe('Mida orav sööb?');
      expect(screen.getByTestId('camp-asks').querySelector('img')).not.toBeNull();

      await give('rohtu');
      expect(line()).toBe('Orav ei söö rohtu.');
      expect(stored()).toEqual(['berries', 'grass']);
      await pass(5000);
      expect(line()).toBe('Mida orav sööb?');

      await give('marju');
      expect(line()).toBe('Nämm, kui hea!');
      expect(screen.queryByTestId('camp-asks')).toBeNull();
      expect(stored()).toEqual(['grass']);
      await meal();
      expect(line()).toBe('Mida karu sööb?');
      await give('rohtu');
      expect(stored()).toEqual([]);
      await meal();
      expect(line()).toBe('Kõhud on täis!');
      await pass(2500);
      expect(screen.getByTestId('path-tray')).toBeInTheDocument();
      expect(useGameStore.getState().activeLearnerProfile.meta.movesShown).toContain('camp-food');
    });

    it('shows what is wanted only after a wrong one, once the child has done it before', async () => {
      setLearnerMeta({ movesShown: ['camp-food'] });
      setLearner({ food: ['berries', 'grass'] });
      renderHome();
      await pass(50);
      expect(screen.getByTestId('camp-asks')).toHaveTextContent('?');
      await give('rohtu');
      await pass(50);
      expect(screen.getByTestId('camp-asks').querySelector('img')).not.toBeNull();
    });

    it('put away, the basket waits beside Lallipall until it is touched or something new has come', async () => {
      setLearner({ food: ['berries'] });
      const { unmount } = renderHome();
      await pass(50);
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.getByTestId('path-tray')).toBeInTheDocument();
      unmount();
      const again = renderHome();
      await pass(50);
      expect(screen.getByTestId('path-tray')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Toidukorv' }));
      expect(basket()).toEqual(['berries']);
      fireEvent.click(screen.getByRole('button', { name: 'Söödan hiljem' }));
      again.unmount();
      setLearner({ food: ['berries', 'grass'] });
      renderHome();
      await pass(50);
      expect(basket()).toEqual(['berries', 'grass']);
    });

    it('says that one is full when it has eaten all of it, and lets it eat in peace', async () => {
      setCamps({ things: createCamps().things });
      setLearner({ food: ['berries', 'nut'] });
      renderHome();
      await pass(50);
      await give('marju');
      const squirrel = document.querySelector('[data-camp-touch="squirrel"]')!;
      fireEvent.click(squirrel);
      expect(document.querySelector('.camp-hops.rider-sings')).toBeNull();
      await meal();
      fireEvent.click(document.querySelector('[data-food="nut"][data-testid="feast-food"]')!);
      await pass(50);
      await meal();
      expect(line()).toBe('Kõht on täis!');
    });

    it('is over at once when it is put away while somebody eats', async () => {
      setLearner({ food: ['berries', 'grass'] });
      renderHome();
      await pass(50);
      await give('marju');
      expect(line()).toBe('Nämm, kui hea!');
      fireEvent.click(screen.getByRole('button', { name: 'Söödan hiljem' }));
      expect(screen.getByTestId('path-tray')).toBeInTheDocument();
      await meal();
      expect(screen.getByTestId('path-tray')).toBeInTheDocument();
      expect(stored()).toEqual(['grass']);
      const shown = () => useGameStore.getState().activeLearnerProfile.meta.movesShown;
      expect(shown()).not.toContain('camp-food');
      fireEvent.click(screen.getByRole('button', { name: 'Toidukorv' }));
      expect(basket()).toEqual(['grass']);
      await give('rohtu');
      fireEvent.click(screen.getByRole('button', { name: 'Söödan hiljem' }));
      expect(shown()).toContain('camp-food');
    });

    it('is put away for one learner only, and nothing else asks meanwhile', async () => {
      setLearner({ food: ['berries'] });
      renderHome();
      await pass(50);
      expect(document.querySelector('[data-home-asks]')).not.toBeNull();
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(document.querySelector('[data-home-asks]')).toBeNull();
      const store = useGameStore.getState();
      act(() => {
        store.setActiveLearner(store.addLearner({ displayName: 'Mari', schoolStage: 2 }));
        setCamps({ things: { ...createCamps().things, summer: ['seats', 'flowers'] } });
        setLearner({ food: ['berries'] });
      });
      await pass(50);
      expect(basket()).toEqual(['berries']);
    });

    it('waits for the question about school', async () => {
      setLearner({ food: ['berries'], schoolStage: undefined });
      setCamps({ sets: 1 });
      renderHome();
      await pass(50);
      expect(screen.getByTestId('stage-question')).toBeInTheDocument();
      expect(basket()).toEqual([]);
      act(() => setLearner({ schoolStage: 1 }));
      await pass(50);
      expect(basket()).toEqual(['berries']);
    });

    it('waits while home asks for something else', async () => {
      setLearner({ food: ['berries'] });
      setCamps({ things: { ...createCamps().things, summer: ['seats'] }, owed: 1 });
      renderHome();
      await pass(50);
      expect(screen.getByTestId('camp-pick')).toBeInTheDocument();
      expect(screen.queryByTestId('feast-food')).toBeNull();
    });
  });
});

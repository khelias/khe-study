import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { EMPTY_CLIMB, firstOf, type Climb } from '../../../engine/lallipall';
import { playCall, playCalls } from '../../../engine/audio';
import { createRound } from '../../../engine/round';
import { STAGE } from '../../../learner/schoolStage';
import { useGameStore } from '../../../stores/gameStore';
import { usePlaySessionStore, type RoundResult } from '../../../stores/playSessionStore';
import { lacksWebgl, noteWebgl } from '../../../utils/webgl';
import type { Aim } from '../stage/sim';
import { hasPassedStart } from '../../../stores/passedStart';
import { LallipallView } from '../View';
import { stillScene } from './stillScene';

vi.mock('../../../engine/audio', () => ({
  playSound: vi.fn(),
  playVaried: vi.fn(),
  playMoment: vi.fn(),
  playSinger: vi.fn(),
  playScaleNote: vi.fn(),
  playCall: vi.fn(),
  playCalls: vi.fn(),
  fetchRecording: vi.fn(() => Promise.resolve(null)),
}));
const { createScene } = vi.hoisted(() => ({ createScene: vi.fn() }));
vi.mock('../stage/scene', () => ({ createScene }));

const onAnswer = vi.fn();
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const until = async (is: () => boolean) => {
  for (let i = 0; i < 400 && !is(); i++) await wait(50);
  expect(is()).toBe(true);
};
const ladder = () => useGameStore.getState().activeLearnerProfile.ladder;
const own = (some: Partial<Climb>) =>
  useGameStore.getState().changeLadder(() => ({ ...EMPTY_CLIMB, ...some }));
const wonTo = (tracks: number) =>
  Object.fromEntries(Array.from({ length: tracks }, (_, i) => [i, 3]));

const show = async (climb: Partial<Climb> = {}, address = '/games/lallipall') => {
  own(climb);
  render(
    <MemoryRouter initialEntries={[address]}>
      <LallipallView
        problem={{ type: 'lallipall', uid: 'lalli' }}
        onAnswer={onAnswer}
        soundEnabled
      />
    </MemoryRouter>,
  );
  await act(() => vi.dynamicImportSettled());
  await wait(100);
};
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const pad = () => screen.getByTestId('lalli-pad');
const track = () => screen.queryByTestId('lalli-track')?.dataset;
const card = () => screen.queryByTestId('lalli-card');
/** The next track, from the map. */
const play = async (climb?: Partial<Climb>) => {
  await show(climb);
  press(/^Mängi rada/);
  await until(() => track()?.phase === 'aim');
};

/** Pulls him back from the middle of the screen by the arrow keys, and lets go. */
const throwHim = async ({ pull, turn }: Aim) => {
  const strike = (key: string, times: number) => {
    for (let i = 0; i < times; i++) fireEvent.keyDown(document.body, { key });
  };
  strike(turn < 0 ? 'ArrowLeft' : 'ArrowRight', Math.max(1, Math.round(Math.abs(turn) / 0.04)));
  strike(pull < 0.5 ? 'ArrowDown' : 'ArrowUp', Math.round(Math.abs(pull - 0.5) / 0.04));
  fireEvent.keyDown(document.body, { key: ' ' });
  await wait(50);
};
const AWAY: Aim = { pull: 0.1, turn: 0.74 };
/** Straight ahead, a little harder or softer each time. */
const clear = async () => {
  for (const pull of [0.54, 0.46, 0.58, 0.42, 0.62]) {
    await until(() => track()?.phase !== 'fly' && track()?.phase !== 'back');
    if (track()?.phase !== 'aim') return;
    await throwHim({ pull, turn: 0 });
  }
  await until(() => track()?.phase === 'done');
};
const loseGraphics = () =>
  fireEvent(document.querySelector('canvas')!, new Event('webglcontextlost'));

describe('LallipallView', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    createScene.mockImplementation(() => Promise.resolve(stillScene()));
    useGameStore.getState().resetGame();
    noteWebgl(true);
    onAnswer.mockReset();
    vi.mocked(playCall).mockClear();
    vi.mocked(playCalls).mockClear();
    usePlaySessionStore.setState({
      round: createRound({ kind: 'tasks', size: 3 }),
      gameState: 'playing',
      heldEnd: null,
    });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('keeps the stars of a cleared track, tells the round of it, and goes on', async () => {
    await play();
    expect(track()?.number).toBe('1');
    await clear();
    expect(ladder().won[0]).toBeGreaterThan(0);
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true);
    await until(() => card() !== null);
    expect(card()).toHaveTextContent('Rada 1 tehtud!');
    press('Edasi');
    await until(() => track()?.phase === 'aim');
    expect(track()?.number).toBe('2');
    press('Tagasi');
    expect(screen.getByTestId('lalli-map').dataset.next).toBe('2');
  });

  it('counts a miss for the way past the track, and tells the round nothing', async () => {
    await play();
    await throwHim(AWAY);
    await until(() => track()?.phase === 'aim');
    expect(ladder().missed).toEqual({ 0: 1 });
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('opens what a day of three has brought from the card, and not from the way past', async () => {
    const result = { starsEarned: 2, level: 1, path: { brings: null } } as RoundResult;
    const round = { ...createRound({ kind: 'tasks', size: 3 }), status: 'reached' as const };
    usePlaySessionStore.setState({ heldEnd: { round, result } });
    await play({ missed: { 0: 40 }, from: 0 });
    press('Tagasi');
    fireEvent.click(document.querySelector('[data-track="1"]')!);
    await until(() => track()?.phase === 'aim');
    press('Järgmine rada');
    expect(track()?.number).toBe('2');
    expect(usePlaySessionStore.getState().gameState).toBe('playing');
    press('Tagasi');
    fireEvent.click(document.querySelector('[data-track="1"]')!);
    await until(() => track()?.phase === 'aim');
    await clear();
    await until(() => card() !== null);
    press('Edasi');
    expect(usePlaySessionStore.getState()).toMatchObject({ gameState: 'round_over', round });
  });

  it('puts the hat of a crate on him, and keeps it', async () => {
    await show({ won: wonTo(15), opened: [1, 2, 3, 4] });
    fireEvent.click(document.querySelector('.lalli-map-foot .ui-btn-primary')!);
    await until(() => track()?.phase === 'shut');
    press('Ava kast');
    expect(ladder()).toMatchObject({ opened: [1, 2, 3, 4, 5], hat: 'bobble' });
    await until(() => card() !== null);
    expect(card()).toHaveTextContent('Kastis oli tutimüts!');
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('has the first tracks open for an older child, with the hand on the one it begins with', async () => {
    useGameStore.getState().setSchoolStage(STAGE.grade3);
    await play();
    expect(track()?.number).toBe(String(firstOf(3) + 1));
    await wait(200);
    expect(screen.getByTestId('lalli-hand')).toBeInTheDocument();
    // Nothing of it is kept, so another school year is another start.
    expect(ladder().from).toBe(0);
  });

  it('calls his name at the first throw of a track and once on a win, not at every throw', async () => {
    await play();
    await throwHim(AWAY);
    expect(playCall).toHaveBeenCalledTimes(1);
    await until(() => track()?.phase === 'aim');
    await throwHim(AWAY);
    expect(playCall).toHaveBeenCalledTimes(1);
    await until(() => track()?.phase === 'aim');
    await clear();
    expect(playCall).toHaveBeenCalledTimes(2);
    expect(playCalls).not.toHaveBeenCalled();
  });

  it('is played by a finger, and a touch alone throws nothing', async () => {
    await play();
    const at = (y: number) => ({ pointerId: 1, clientX: 200, clientY: y });
    pad().setPointerCapture = vi.fn();
    fireEvent.pointerDown(pad(), at(400));
    fireEvent.pointerUp(pad(), at(400));
    expect(track()?.phase).toBe('aim');
    fireEvent.pointerDown(pad(), at(400));
    fireEvent.pointerMove(pad(), at(500));
    fireEvent.pointerCancel(pad(), at(500));
    expect(track()?.phase).toBe('aim');
    fireEvent.pointerDown(pad(), at(400));
    fireEvent.pointerMove(pad(), at(500));
    fireEvent.pointerUp(pad(), at(500));
    expect(track()?.phase).toBe('fly');
  });

  it('turns the sound off on the map', async () => {
    await show();
    press('Heli');
    expect(useGameStore.getState().soundEnabled).toBe(false);
  });

  it('shows every hat, and he wears only one that is won', async () => {
    await show({ opened: [5] });
    press('Mütsid');
    press('Järgmine');
    expect(ladder().hat).toBe('bobble');
    press('Järgmine');
    expect(screen.getByText('Kastis pärast 27. rada')).toBeInTheDocument();
    press('Valmis');
    expect(ladder().hat).toBe('bobble');
    expect(screen.getByTestId('lalli-map')).toBeInTheDocument();
  });

  it('lets two play to the end and again, without the round', async () => {
    await show();
    press('Kahekesi');
    const duel = () => screen.getByTestId('lalli-duel').dataset;
    expect(duel().turn).toBe('green');
    for (let i = 0; i < 6; i++) {
      await until(() => duel().phase === 'aim');
      expect(duel().turn).toBe(i % 2 === 0 ? 'green' : 'red');
      await throwHim(i === 0 ? { pull: 0.58, turn: -0.32 } : AWAY);
    }
    await until(() => duel().phase === 'end');
    expect(screen.getByTestId('lalli-duel-end')).toBeInTheDocument();
    press('Uuesti');
    await wait(50);
    expect(duel()).toMatchObject({ phase: 'aim', turn: 'red' });
    press('Tagasi');
    expect(screen.getByTestId('lalli-map')).toBeInTheDocument();
    expect(onAnswer).not.toHaveBeenCalled();
    expect(ladder()).toEqual(EMPTY_CLIMB);
  });

  it('goes on with a game for two when the graphics are lost in mid-throw', async () => {
    await show();
    press('Kahekesi');
    const duel = () => screen.queryByTestId('lalli-duel')?.dataset;
    const crates = () => Number(screen.getByTestId('lalli-green').dataset.score);
    await throwHim({ pull: 0.58, turn: -0.32 });
    await until(() => duel()?.phase === 'aim');
    const played = crates();
    expect(played).toBeGreaterThan(0);
    press('Tagasi');
    press('Kahekesi');
    expect(crates()).toBe(0);
    await throwHim({ pull: 0.58, turn: -0.32 });
    loseGraphics();
    await until(() => duel()?.phase === 'aim');
    expect(duel()?.turn).toBe('red');
    expect(crates()).toBe(played);
  });

  describe('once a parent allows telling what is played', () => {
    const fetched = vi.fn(() => Promise.resolve(new Response()));
    const lines = () => fetched.mock.calls.map((call) => String((call as unknown[])[0]));
    beforeEach(() => {
      vi.stubGlobal('fetch', fetched);
      fetched.mockClear();
      useGameStore.getState().setSharesPlay(true);
    });
    afterEach(() => vi.unstubAllGlobals());

    it('tells a track looked at, one left after a throw, one won, and one played anew', async () => {
      await play();
      press('Tagasi');
      await wait(0);
      press(/^Mängi rada/);
      await until(() => track()?.phase === 'aim');
      await throwHim(AWAY);
      await until(() => track()?.phase === 'aim');
      press('Tagasi');
      await wait(0);
      press(/^Mängi rada/);
      await until(() => track()?.phase === 'aim');
      await clear();
      await until(() => card() !== null);
      fireEvent.click(within(card()!).getByRole('button', { name: 'Uuesti' }));
      await until(() => track()?.phase === 'aim');
      await throwHim(AWAY);
      await until(() => track()?.phase === 'aim');
      press('Tagasi');
      await wait(0);
      expect(lines().map((line) => line.replace(/\/\d+\/(\w+)$/, ' $1'))).toEqual([
        '/played/lallipall/1 looked',
        '/played/lallipall/1 left',
        '/played/lallipall/1 reached',
        '/played/lallipall/1 left',
      ]);
    });

    it('keeps one sitting on a track while the phone takes the graphics away', async () => {
      await play();
      await throwHim(AWAY);
      await until(() => track()?.phase === 'aim');
      loseGraphics();
      await until(() => track()?.phase === 'aim');
      expect(fetched).not.toHaveBeenCalled();
      press('Tagasi');
      await wait(0);
      expect(lines()).toEqual([expect.stringMatching(/^\/played\/lallipall\/1\/\d+\/left$/)]);
    });

    it('tells nothing of the first throw of all', async () => {
      await show({}, '/games/lallipall?first');
      await until(() => track()?.phase === 'aim');
      await clear();
      cleanup();
      await wait(0);
      expect(fetched).not.toHaveBeenCalled();
    });
  });

  describe('at the first throw of a child who is new here', () => {
    const first = (climb?: Partial<Climb>) => show(climb, '/games/lallipall?first');
    const path = () => useGameStore.getState().activeLearnerProfile.meta.path;

    it('is on the track at once, and the hit fills the first place of the path without a round', async () => {
      await first();
      await until(() => track()?.phase === 'aim');
      expect(screen.getByRole('status')).toHaveTextContent('Tõmba mind ja lase lahti!');
      expect(screen.queryByTestId('lalli-score')).toBeNull();
      expect(screen.getByRole('button', { name: 'Koju' })).toBeInTheDocument();
      await clear();
      expect(ladder().won[0]).toBeGreaterThan(0);
      expect(onAnswer).not.toHaveBeenCalled();
      expect(path()?.slots.map(({ done }) => done)).toEqual([true, false, false]);
      expect(path()?.slots[0]?.gameId).toBe('lallipall');
      await until(() => card() !== null);
      expect(card()).toHaveTextContent(/^Tabasid!Edasi$/);
      // The class is said later, and the place stays filled.
      useGameStore.getState().setSchoolStage(STAGE.grade2);
      expect(path()?.slots[0]).toMatchObject({ gameId: 'lallipall', done: true });
      expect(path()?.slots.filter(({ gameId }) => gameId === 'lallipall')).toHaveLength(1);
    });

    it("fills none of the games a parent's focus asks for", async () => {
      useGameStore.getState().setParentFocus({ kind: 'subject', subject: 'math' });
      await first();
      await until(() => track()?.phase === 'aim');
      await clear();
      // This game may be dealt as the third of the path, and then the hit fills that place.
      expect(path()?.slots[0]?.gameId).not.toBe('lallipall');
      expect(path()?.slots.filter(({ done, gameId }) => done && gameId !== 'lallipall')).toEqual(
        [],
      );
      expect(
        path()
          ?.slots.slice(0, 2)
          .map(({ done }) => done),
      ).toEqual([false, false]);
    });

    it('has a way on after many misses', async () => {
      await first({ missed: { 0: 7 } });
      await until(() => track()?.phase === 'aim');
      press('Edasi');
      expect(hasPassedStart(useGameStore.getState().activeLearnerId)).toBe(true);
    });

    it('is the map for one who is not new', async () => {
      useGameStore.getState().setSchoolStage(STAGE.reader);
      await first();
      expect(screen.getByTestId('lalli-map')).toBeInTheDocument();
    });

    it.each([
      ['there is no 3D', () => Promise.resolve(null)],
      ['its files did not come', () => Promise.reject(new Error('offline'))],
    ])('leads on where %s', async (_, scene) => {
      createScene.mockImplementation(scene);
      await first();
      press('Edasi');
      expect(hasPassedStart(useGameStore.getState().activeLearnerId)).toBe(true);
    });
  });

  it('lays the track anew when the graphics are lost', async () => {
    await play();
    await throwHim(AWAY);
    loseGraphics();
    await until(() => track()?.phase === 'aim');
    expect(createScene).toHaveBeenCalled();
    expect(ladder().missed).toEqual({});
  });

  it('leaves the bar in sight where there is no 3D, and the path hears of it', async () => {
    createScene.mockImplementation(() => Promise.resolve(null));
    await show();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByTestId('lalli-map')).toBeNull();
    expect(screen.getByTestId('lallipall')).not.toHaveClass('z-30');
    expect(lacksWebgl()).toBe(true);
  });

  it('offers to try again when its files did not come', async () => {
    createScene.mockImplementation(() => Promise.reject(new Error('offline')));
    await show();
    expect(screen.getByRole('button', { name: 'Proovi uuesti' })).toBeInTheDocument();
    expect(screen.getByTestId('lallipall')).not.toHaveClass('z-30');
    expect(lacksWebgl()).toBe(false);
  });

  const flight = () => screen.getByTestId('lalli-flight-pad');
  const finger = (y: number, x = 200) => ({ pointerId: 1, clientX: x, clientY: y });
  /** The track on which a friend is met for the first time, with his skill by now. */
  const withFriend = async (level: number) => {
    await play({
      won: wonTo(firstOf(level)),
      opened: Array.from({ length: level }, (_, i) => i + 1),
    });
    await throwHim({ pull: 0.42, turn: 0 });
    await until(() => screen.queryByTestId('lalli-flight-pad') !== null);
  };

  it('steers him with a finger or the arrows once he has the hair of Liisu', async () => {
    await withFriend(8);
    expect(screen.getByRole('status')).toHaveTextContent('Hoia sõrme ekraanil ja juhi teda!');
    flight().setPointerCapture = vi.fn();
    fireEvent.pointerDown(flight(), finger(400));
    await until(() => screen.getByRole('status').textContent === '');
    fireEvent.pointerCancel(flight(), finger(400));
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    fireEvent.keyUp(document.body, { key: 'ArrowLeft' });
    await until(() => /aim|done/.test(track()?.phase ?? ''));
  });

  it.each(['finger', 'keys'])(
    'sends him where the %s shows, once Muki has stopped the time',
    async (by) => {
      await withFriend(15);
      await wait(200);
      fireEvent.keyDown(document.body, { key: ' ' });
      await until(() => track()?.phase === 'point');
      expect(screen.getByRole('status')).toHaveTextContent('Näita, kuhu ta lendab!');
      if (by === 'finger') {
        flight().setPointerCapture = vi.fn();
        // One that is taken away shows nothing.
        fireEvent.pointerDown(flight(), finger(300));
        fireEvent.pointerCancel(flight(), finger(300));
        await wait(100);
        expect(track()?.phase).toBe('point');
        fireEvent.pointerDown(flight(), finger(300));
        fireEvent.pointerMove(flight(), finger(250));
        fireEvent.pointerUp(flight(), finger(250));
      } else {
        fireEvent.keyDown(document.body, { key: 'ArrowUp' });
        expect(track()?.phase).toBe('point');
        fireEvent.keyDown(document.body, { key: ' ' });
      }
      await until(() => track()?.phase !== 'point');
    },
  );
});

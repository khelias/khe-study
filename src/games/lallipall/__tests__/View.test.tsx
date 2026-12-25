import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { EMPTY_BALL, type BallState } from '../../../engine/lallipall';
import { createRound } from '../../../engine/round';
import { useGameStore } from '../../../stores/gameStore';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { takeHint } from '../../../test/takeHint';
import { lacksWebgl } from '../../../utils/webgl';
import type { Aim } from '../stage/sim';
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
const spendStars = vi.fn(() => true);
const PROBLEM = {
  type: 'lallipall' as const,
  uid: 'lalli',
  tracks: ['bog-1', 'ice-1', 'beach-1'],
};
const show = async () => {
  render(
    <LallipallView
      problem={PROBLEM}
      onAnswer={onAnswer}
      soundEnabled
      stars={3}
      spendStars={spendStars}
    />,
  );
  await vi.dynamicImportSettled();
  await wait(100);
};
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const until = async (is: () => boolean) => {
  for (let i = 0; i < 400 && !is(); i++) await wait(50);
  expect(is()).toBe(true);
};
const pad = () => screen.getByTestId('lalli-pad');
const phase = () => screen.getByTestId('lalli-round').dataset.phase;
const track = () => screen.getByTestId('lalli-round').dataset.track;
const ball = () => useGameStore.getState().activeLearnerProfile.ball;
const own = (state: BallState) => useGameStore.getState().changeBall(() => state);

/** Pulls him back from the middle of the screen by the arrow keys, and lets go. */
const throwHim = async ({ pull, turn }: Aim) => {
  const press = (key: string, times: number) => {
    for (let i = 0; i < times; i++) fireEvent.keyDown(document.body, { key });
  };
  press(turn < 0 ? 'ArrowLeft' : 'ArrowRight', Math.max(1, Math.round(Math.abs(turn) / 0.04)));
  press(pull < 0.5 ? 'ArrowDown' : 'ArrowUp', Math.round(Math.abs(pull - 0.5) / 0.04));
  fireEvent.keyDown(document.body, { key: ' ' });
  await wait(50);
};
const AWAY: Aim = { pull: 0.1, turn: 0.74 };
/** Three throws beside the crates. */
const lose = async () => {
  for (let i = 0; i < 3; i++) {
    await until(() => phase() === 'aim');
    await throwHim(AWAY);
  }
  await until(() => phase() === 'lost');
};
/** Straight ahead, a little harder each time. */
const clear = async () => {
  for (const pull of [0.42, 0.46, 0.5]) {
    await until(() => phase() !== 'fly' && phase() !== 'back');
    if (phase() !== 'aim') return;
    await throwHim({ pull, turn: 0 });
  }
  await until(() => phase() === 'joy');
};

describe('LallipallView', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    createScene.mockImplementation(() => Promise.resolve(stillScene()));
    localStorage.clear();
    own(EMPTY_BALL);
    onAnswer.mockReset();
    // The round hears of a lost life and goes on.
    usePlaySessionStore.setState({
      round: createRound({ kind: 'tasks', size: 3 }),
      firstMove: false,
      kept: {},
    });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('counts a cleared track, keeps it and goes on to the next place', async () => {
    await show();
    expect(track()).toBe('bog-1');
    await clear();
    expect(ball().cleared).toEqual(['bog-1']);
    expect(onAnswer).not.toHaveBeenCalled();
    await until(() => track() === 'ice-1');
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(true, { item: 'bog-1' });
    expect(phase()).toBe('aim');
  });

  it('costs a life when the throws are gone, once, and lays the same track again', async () => {
    await show();
    await lose();
    await until(() => phase() === 'aim');
    expect(onAnswer).toHaveBeenCalledExactlyOnceWith(false, { item: 'bog-1', revealed: true });
    expect(track()).toBe('bog-1');
    expect(ball().cleared).toEqual([]);
  });

  it('puts a new hat on him, and waits for the child to go on', async () => {
    own({ cleared: ['ice-1', 'ice-2'], hat: 'none' });
    await show();
    await clear();
    await until(() => phase() === 'hat');
    expect(ball().hat).toBe('bobble');
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Edasi' }));
    await until(() => track() === 'ice-1');
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('goes on with a throw made before the child went away', async () => {
    await show();
    await throwHim(AWAY);
    expect(phase()).toBe('fly');
    cleanup();
    await show();
    expect(phase()).toBe('aim');
    expect(screen.getByLabelText('Viskeid alles: 2')).toBeInTheDocument();
  });

  it('sells the way past the bounce once for a track', async () => {
    await show();
    takeHint('way');
    expect(spendStars).toHaveBeenCalledWith(1);
    expect(screen.getByTestId('hint-lamp')).toBeDisabled();
  });

  it('is played by a finger, and a touch alone throws nothing', async () => {
    await show();
    const at = (y: number) => ({ pointerId: 1, clientX: 200, clientY: y });
    pad().setPointerCapture = vi.fn();
    fireEvent.pointerDown(pad(), at(400));
    fireEvent.pointerUp(pad(), at(400));
    expect(phase()).toBe('aim');
    fireEvent.pointerDown(pad(), at(400));
    fireEvent.pointerMove(pad(), at(500));
    fireEvent.pointerCancel(pad(), at(500));
    expect(phase()).toBe('aim');
    fireEvent.pointerDown(pad(), at(400));
    fireEvent.pointerMove(pad(), at(500));
    fireEvent.pointerUp(pad(), at(500));
    expect(phase()).toBe('fly');
  });

  it('lets two play to the end and again, without the round', async () => {
    await show();
    fireEvent.click(screen.getByRole('button', { name: 'Kahekesi' }));
    const duel = () => screen.getByTestId('lalli-duel').dataset;
    expect(duel().turn).toBe('green');
    for (let i = 0; i < 6; i++) {
      await until(() => duel().phase === 'aim');
      expect(duel().turn).toBe(i % 2 === 0 ? 'green' : 'red');
      await throwHim(i === 0 ? { pull: 0.5, turn: 0 } : AWAY);
    }
    await until(() => duel().phase === 'end');
    expect(screen.getByTestId('lalli-duel-end')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Uuesti' }));
    await wait(50);
    expect(duel()).toMatchObject({ phase: 'aim', turn: 'red' });
    fireEvent.click(screen.getByRole('button', { name: 'Tagasi' }));
    expect(track()).toBe('bog-1');
    expect(onAnswer).not.toHaveBeenCalled();
    expect(ball()).toEqual(EMPTY_BALL);
  });

  it('shows every hat, and he wears only one that is won', async () => {
    own({ cleared: ['a', 'b', 'c', 'd'], hat: 'none' });
    await show();
    fireEvent.click(screen.getByRole('button', { name: 'Mütsid' }));
    const next = () => fireEvent.click(screen.getByRole('button', { name: 'Järgmine' }));
    next();
    expect(ball().hat).toBe('bobble');
    next();
    expect(screen.getByText('Läbi veel 2 uut rada')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Valmis' }));
    expect(ball().hat).toBe('bobble');
  });

  it('says so where there is no 3D, and the path hears of it', async () => {
    createScene.mockImplementation(() => Promise.resolve(null));
    await show();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(lacksWebgl()).toBe(true);
  });

  it('offers to try again when its files did not come', async () => {
    createScene.mockImplementation(() => Promise.reject(new Error('offline')));
    await show();
    expect(screen.getByRole('button', { name: 'Proovi uuesti' })).toBeInTheDocument();
    expect(lacksWebgl()).toBe(false);
  });

  const loseGraphics = () =>
    fireEvent(document.querySelector('canvas')!, new Event('webglcontextlost'));

  it('says which hat was won also when the graphics were lost meanwhile', async () => {
    own({ cleared: ['ice-1', 'ice-2'], hat: 'none' });
    await show();
    await clear();
    loseGraphics();
    await until(() => screen.queryByTestId('lalli-new-hat') !== null);
    expect(screen.getByText('Said tutimütsi!')).toBeInTheDocument();
  });

  it('goes on with a game for two when the graphics are lost in mid-throw', async () => {
    await show();
    fireEvent.click(screen.getByRole('button', { name: 'Kahekesi' }));
    const duel = () => screen.queryByTestId('lalli-duel')?.dataset;
    const crates = () => Number(screen.getByTestId('lalli-green').dataset.score);
    await throwHim({ pull: 0.66, turn: -0.04 });
    await until(() => duel()?.phase === 'aim');
    const played = crates();
    expect(played).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Tagasi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Kahekesi' }));
    expect(crates()).toBe(0);
    await throwHim({ pull: 0.66, turn: -0.04 });
    loseGraphics();
    await until(() => duel()?.phase === 'aim');
    expect(duel()?.turn).toBe('red');
    expect(crates()).toBe(played);
  });

  it('lays the track anew when the graphics are lost', async () => {
    await show();
    await throwHim(AWAY);
    await until(() => phase() === 'aim');
    loseGraphics();
    await until(() => screen.queryByTestId('lalli-round') !== null);
    expect(createScene).toHaveBeenCalled();
    expect(screen.getByLabelText('Viskeid alles: 2')).toBeInTheDocument();
  });
});

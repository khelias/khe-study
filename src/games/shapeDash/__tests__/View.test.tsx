import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ShapeDashView } from '../View';
import { playMoment, playSound } from '../../../engine/audio';
import { NUT_POINTS } from '../../../engine/shapeDash';
import { useGameStore } from '../../../stores/gameStore';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { setLearnerMeta } from '../../../test/utils';
import type { ShapeDashGate, ShapeDashProblem } from '../../../types/game';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

const gate = (x: number, over: Partial<ShapeDashGate> = {}): ShapeDashGate => ({
  x,
  contentItemId: 'q',
  prompt: 'Milline on ring?',
  shapes: [
    { type: 'square', label: 'Ruut', isCorrect: false },
    { type: 'circle', label: 'Ring', isCorrect: true },
    { type: 'triangle', label: 'Kolmnurk', isCorrect: false },
  ],
  ...over,
});
const track = (over: Partial<ShapeDashProblem> = {}): ShapeDashProblem => ({
  type: 'shape_dash',
  uid: 'run',
  scrollSpeed: 100,
  obstacles: [],
  nuts: [],
  mushrooms: [],
  gates: [gate(200), gate(500)],
  ...over,
});

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const show = (problem = track(), props = {}) => {
  const view = (more = {}) => (
    <ShapeDashView
      problem={problem}
      onAnswer={onAnswer}
      soundEnabled
      stars={9}
      spendStars={spendStars}
      {...props}
      {...more}
    />
  );
  const { rerender } = render(view());
  return (more: object) => rerender(view(more));
};
const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
const plate = (name: string) => screen.getByRole('button', { name });
const jumpArea = () => screen.queryByRole('button', { name: 'Hüppa' });
const said = () => screen.getByRole('status').textContent;
const space = (target: Element, repeat = false) => fireEvent.keyDown(target, { key: ' ', repeat });

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
});
afterEach(() => vi.useRealTimers());

describe('ShapeDashView', () => {
  it('runs by itself to the gate and waits there for the right shape', () => {
    show();
    expect(screen.getByTestId('shape-dash-prompt').textContent).toBe('Puuduta, et hüpata');
    wait(2000);
    expect(jumpArea()).toBeNull();
    expect(screen.getByTestId('shape-dash-prompt').textContent).toBe('Milline on ring?');
    wait(10_000);
    fireEvent.click(plate('Ring'));
    fireEvent.click(plate('Ring'));
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false }]]);
    wait(600);
    expect(jumpArea()).toBeTruthy();
    wait(4000);
    expect(plate('Ring')).toBeEnabled();
  });

  it('shuts a wrong shape, and the right one after it counts as shown', () => {
    show();
    wait(2000);
    fireEvent.click(plate('Ruut'));
    fireEvent.click(plate('Ruut'));
    expect(onAnswer.mock.calls).toEqual([[false]]);
    expect(said()).toBe('Vale kujund. Proovi teist.');
    expect(plate('Ruut')).toBeDisabled();
    fireEvent.click(plate('Ring'));
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true });
    // The next gate starts clean.
    wait(5000);
    expect(plate('Ruut')).toBeEnabled();
  });

  it('a stumble costs no answer and goes back', () => {
    show(track({ obstacles: [{ x: 100, type: 'stump' }] }));
    wait(1200);
    expect(said()).toBe('Orav komistas. Tagasi viimase värava juurde.');
    expect(onAnswer).not.toHaveBeenCalled();
    expect(vi.mocked(playMoment)).not.toHaveBeenCalled();
  });

  it('jumps over it at a tap or with Space, and picks up nuts', () => {
    show(
      track({
        obstacles: [{ x: 100, type: 'stump' }],
        nuts: [{ id: 'n', x: 100, y: 100 }],
      }),
    );
    wait(680);
    space(document.body);
    wait(1400);
    expect(plate('Ring')).toBeTruthy();
    expect(vi.mocked(playSound).mock.calls.map(([name]) => name)).toEqual(['hop', 'nut']);
    expect(usePlaySessionStore.getState().score).toBe(NUT_POINTS);
  });

  it('writes the nuts to the record when the child leaves', () => {
    usePlaySessionStore.getState().startGame('shape_dash');
    setLearnerMeta({ highScores: {} });
    show(track({ nuts: [{ id: 'n', x: 60, y: 20 }] }));
    wait(1000);
    expect(useGameStore.getState().getHighScore('shape_dash')).toBe(0);
    // As a new level does before the view leaves.
    usePlaySessionStore.setState({ score: 0 });
    cleanup();
    expect(useGameStore.getState().getHighScore('shape_dash')).toBe(NUT_POINTS);
  });

  it('gives a child who uses keys the first plate, and a held Space picks nothing', () => {
    show();
    space(jumpArea()!);
    wait(2000);
    expect(document.activeElement).toBe(plate('Ruut'));
    expect(space(plate('Ruut'), true)).toBe(false);
    expect(space(plate('Ruut'))).toBe(true);
  });

  it('puts no focus ring in front of a child who taps', () => {
    show();
    fireEvent.pointerDown(jumpArea()!);
    wait(2000);
    expect(document.activeElement).not.toBe(plate('Ruut'));
    space(document.body);
    expect(document.activeElement).toBe(plate('Ruut'));
  });

  it('holds still while a sheet covers it', () => {
    const set = show(track(), { paused: true });
    wait(5000);
    expect(jumpArea()).toBeTruthy();
    space(document.body);
    set({ paused: false });
    wait(2000);
    expect(plate('Ring')).toBeTruthy();
    expect(vi.mocked(playSound)).not.toHaveBeenCalledWith('hop', true);
  });

  it('shows the right shape for stars, once, and only at a gate', () => {
    show();
    expect(screen.queryByTestId('paid-hint-reveal_gate')).toBeNull();
    wait(2000);
    const hint = screen.getByTestId('paid-hint-reveal_gate');
    fireEvent.click(hint);
    fireEvent.click(hint);
    expect(spendStars.mock.calls).toEqual([[2]]);
    expect(said()).toBe('Ring');
    fireEvent.click(plate('Ring'));
    expect(onAnswer).toHaveBeenCalledWith(true, { revealed: true });
  });

  it('shows the row a "what comes next" question is about', () => {
    const row = [
      { type: 'circle', label: 'Ring' },
      { type: 'square', label: 'Ruut' },
    ] as const;
    show(track({ gates: [gate(200, { prompt: 'Mis tuleb järgmisena?', row: [...row] })] }));
    wait(2000);
    expect(screen.getByRole('img', { name: 'Ring, Ruut' })).toBeTruthy();
  });
});

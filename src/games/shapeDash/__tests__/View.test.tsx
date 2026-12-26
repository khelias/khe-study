import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ShapeDashView } from '../View';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import { playMoment, playSound } from '../../../engine/audio';
import { createRound } from '../../../engine/round';
import { NUT_POINTS, type RunState } from '../../../engine/shapeDash';
import { useGameStore } from '../../../stores/gameStore';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { learnerMeta, setLearnerMeta } from '../../../test/utils';
import type { ShapeDashGate, ShapeDashProblem, ShapeDashStretch } from '../../../types/game';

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
  stretches: [],
  nuts: [],
  gates: [gate(200), gate(500)],
  nest: 800,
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
const area = () => screen.queryByTestId('shape-dash-touch');
const prompt = () => screen.queryByTestId('shape-dash-prompt')?.textContent;
const stumpAt = (x: number): ShapeDashStretch => ({
  kind: 'stumps',
  from: 10,
  to: 140,
  things: [{ x, type: 'stump' }],
});
const glide: ShapeDashStretch = { kind: 'glide', from: 50, to: 1500, bees: [] };
const run = () => (document.querySelector('canvas') as unknown as { run: RunState }).run;
const holding = () => run().holding;
const inNest = () => useGameStore.getState().activeLearnerProfile.meta.nestNuts;
const nutsAt = (count: number, x: number) =>
  Array.from({ length: count }, (_, i) => ({ id: `${i}`, x, y: 20 }));
const said = () => screen.getByRole('status').textContent;
const space = (target: Element, repeat = false) => fireEvent.keyDown(target, { key: ' ', repeat });

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
  setLearnerMeta({ nestNuts: 0 });
});
afterEach(() => vi.useRealTimers());

describe('ShapeDashView', () => {
  it('runs by itself to the gate and waits there for the right shape', () => {
    show();
    expect(area()).toBeTruthy();
    wait(2000);
    expect(area()).toBeNull();
    expect(prompt()).toBe('Milline on ring?');
    wait(10_000);
    fireEvent.click(plate('Ring'));
    fireEvent.click(plate('Ring'));
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false, item: 'q' }]]);
    wait(600);
    expect(area()).toBeTruthy();
    wait(4000);
    expect(plate('Ring')).toBeEnabled();
  });

  it('waits under the first hand until the child touches it, and jumps then', () => {
    usePlaySessionStore.setState({ firstMove: true });
    show(track({ stretches: [stumpAt(100)] }));
    wait(10_000);
    expect(run().x).toBe(0);
    expect(said()).toBe('');
    // As the hand does at the touch.
    act(() => usePlaySessionStore.getState().endFirstMove());
    fireEvent.pointerDown(area()!);
    wait(100);
    expect(run().x).toBeGreaterThan(0);
    expect(run().lift).toBeGreaterThan(0);
  });

  it('says where the squirrel goes until its first gate is passed', () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 8 }) });
    show(track({ gates: [gate(2000), gate(4000)] }), { level: 3 });
    expect(prompt()).toBe('Aita orav pessa!');
    act(() => void usePlaySessionStore.getState().recordRoundAnswer(true));
    expect(prompt()).toBeUndefined();
  });

  it('shuts a wrong shape, and the right one after it counts as shown', () => {
    show();
    wait(2000);
    fireEvent.click(plate('Ruut'));
    fireEvent.click(plate('Ruut'));
    expect(onAnswer.mock.calls).toEqual([[false, { item: 'q' }]]);
    expect(said()).toBe('See ei sobi. Proovi teist.');
    expect(plate('Ruut')).toBeDisabled();
    fireEvent.click(plate('Ring'));
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true, item: 'q' });
    // The next gate starts clean.
    wait(5000);
    expect(plate('Ruut')).toBeEnabled();
  });

  it.each([
    [stumpAt(130), 'Puuduta ja orav hüppab'],
    [{ kind: 'leaves', from: 20, to: 900, leaves: [], pace: 2.5 }, 'Puuduta ja orav hüppab lehele'],
    [
      { kind: 'ropes', from: 20, to: 900, ropes: [{ x: 170, turn: 0 }] },
      'Puuduta ja orav laseb köie lahti',
    ],
    [
      { kind: 'slope', from: 20, to: 2390, waves: 6 },
      'Allamäge hoia sõrm ekraanil, ülesmäge tõsta üles',
    ],
    [{ ...glide, from: 20 }, 'Hoia sõrm ekraanil, siis tõused'],
  ] as [ShapeDashStretch, string][])(
    'says what to do in a stretch at the first two levels',
    (stretch, how) => {
      for (const level of [1, 2, 3]) {
        show(track({ stretches: [stretch], gates: [gate(3000)] }), { level });
        wait(400);
        expect(prompt()).toBe(level < 3 ? how : undefined);
        cleanup();
      }
    },
  );

  it('slides the bog slower than the walk, and with it when nothing may slide apart', () => {
    const far = () =>
      Number(/translate3d\((-?[\d.]+)/.exec(document.querySelector('img')!.style.transform)?.[1]);
    const moved = () => {
      show(track({ gates: [gate(3000)] }));
      wait(2500);
      const from = far();
      wait(1000);
      const by = Math.abs(far() - from);
      cleanup();
      return by;
    };
    const context = vi.spyOn(HTMLCanvasElement.prototype, 'getContext');
    const nothing = () => undefined;
    context.mockImplementation(function (this: HTMLCanvasElement) {
      return new Proxy(
        { canvas: this },
        { get: (on, key) => (key === 'canvas' ? on.canvas : nothing), set: () => true },
      ) as never;
    });
    const usual = moved();
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener: nothing,
      removeEventListener: nothing,
    }));
    const still = moved();
    vi.unstubAllGlobals();
    context.mockRestore();
    expect(usual).toBeGreaterThan(0);
    expect(still).toBeGreaterThan(usual * 8);
  });

  it('a fall costs no answer, is told, and goes on from the same place', () => {
    show(track({ stretches: [stumpAt(100)] }));
    wait(1200);
    expect(said()).toBe('Orav komistas. Proovi uuesti.');
    expect(onAnswer).not.toHaveBeenCalled();
    expect(vi.mocked(playMoment)).not.toHaveBeenCalled();
  });

  it('jumps over it at a tap or with Space, and picks up nuts', () => {
    show(track({ stretches: [stumpAt(100)], nuts: [{ id: 'n', x: 100, y: 100 }] }));
    wait(680);
    space(document.body);
    wait(1500);
    expect(plate('Ring')).toBeTruthy();
    expect(vi.mocked(playSound).mock.calls.map(([name]) => name)).toEqual(['hop', 'nut']);
    expect(usePlaySessionStore.getState().score).toBe(NUT_POINTS);
  });

  it('is held by a finger or Space until it is let go', () => {
    show(track({ stretches: [glide], gates: [gate(2000)] }));
    wait(700);
    fireEvent.pointerDown(area()!, { pointerId: 1 });
    fireEvent.pointerDown(area()!, { pointerId: 2 });
    wait(100);
    fireEvent.pointerUp(window, { pointerId: 2 });
    wait(100);
    expect(holding()).toBe(true);
    fireEvent.pointerUp(window, { pointerId: 1 });
    wait(100);
    expect(holding()).toBe(false);
    space(document.body);
    wait(100);
    expect(holding()).toBe(true);
    fireEvent.keyUp(document.body, { key: ' ' });
    wait(100);
    expect(holding()).toBe(false);
  });

  it('a finger held since before a sheet holds nothing after it', () => {
    const set = show(track({ stretches: [glide], gates: [gate(2000)] }));
    wait(700);
    fireEvent.pointerDown(area()!, { pointerId: 1 });
    wait(100);
    set({ paused: true });
    set({ paused: false });
    wait(100);
    expect(holding()).toBe(false);
  });

  it('brings the nuts home once, and a new friend with them', () => {
    setLearnerMeta({ nestNuts: 57 });
    show(track({ gates: [gate(200)], nest: 500, nuts: nutsAt(4, 60) }));
    wait(2000);
    expect(inNest()).toBe(57);
    fireEvent.click(plate('Ring'));
    wait(1700);
    expect(inNest()).toBe(61);
    expect(prompt()).toBe('Pessa tuli uus sõber!');
    cleanup();
    expect(inNest()).toBe(61);
  });

  it('says how many nuts the nest has, and when the next friend comes', () => {
    setLearnerMeta({ nestNuts: 70 });
    show(track({ gates: [gate(200)], nest: 500, nuts: nutsAt(4, 60) }));
    wait(2000);
    fireEvent.click(plate('Ring'));
    wait(1700);
    expect(prompt()).toBe('Pähkleid pesas: 74. Uus sõber tuleb, kui neid on 200.');
    expect(said()).toBe(prompt());
  });

  it('brings the nuts to the nest also when the child leaves on the way', () => {
    show(track({ nuts: nutsAt(3, 60) }));
    wait(1000);
    expect(screen.getByTestId('shape-dash-nuts').textContent).toBe('Pähkleid kaasas:3');
    cleanup();
    expect(inNest()).toBe(3);
  });

  it('writes the nuts to the record when the child leaves', () => {
    usePlaySessionStore.getState().startGame('shape_dash');
    setLearnerMeta({ highScores: {} });
    show(track({ nuts: [{ id: 'n', x: 60, y: 20 }] }));
    wait(1000);
    expect(learnerMeta().highScores.shape_dash).toBeUndefined();
    // As a new level does before the view leaves.
    usePlaySessionStore.setState({ score: 0 });
    cleanup();
    expect(learnerMeta().highScores.shape_dash).toBe(NUT_POINTS);
  });

  it('gives a child who uses keys the first plate, and a held Space picks nothing', () => {
    show();
    space(area()!);
    wait(2000);
    expect(document.activeElement).toBe(plate('Ruut'));
    expect(space(plate('Ruut'), true)).toBe(false);
    expect(space(plate('Ruut'))).toBe(true);
  });

  it('puts no focus ring in front of a child who taps', () => {
    show();
    fireEvent.pointerDown(area()!);
    wait(2000);
    expect(document.activeElement).not.toBe(plate('Ruut'));
    space(document.body);
    expect(document.activeElement).toBe(plate('Ruut'));
  });

  it('holds still while a sheet covers it', () => {
    const set = show(track(), { paused: true });
    wait(5000);
    expect(area()).toBeTruthy();
    space(document.body);
    set({ paused: false });
    wait(2000);
    expect(plate('Ring')).toBeTruthy();
    expect(vi.mocked(playSound)).not.toHaveBeenCalledWith('hop', true);
  });

  it('shows the right shape for stars, once, and only at a gate', () => {
    show();
    expect(hintsOffered()).toEqual([]);
    wait(2000);
    takeHint('reveal_gate');
    expect(hintsOffered()).toEqual([]);
    expect(spendStars.mock.calls).toEqual([[2]]);
    expect(said()).toBe('Ring');
    fireEvent.click(plate('Ring'));
    expect(onAnswer).toHaveBeenCalledWith(true, { revealed: true, item: 'q' });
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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { playSound } from '../../../engine/audio';
import { createRound } from '../../../engine/round';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { takeHint } from '../../../test/takeHint';
import type { UnitConversionProblem } from '../../../types/game';
import { UnitConversionView } from '../View';

vi.mock('../../../engine/audio', () => ({
  playSound: vi.fn(),
  playMoment: vi.fn(),
  playRecording: vi.fn(),
  fetchRecording: vi.fn(),
}));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

const problem: UnitConversionProblem = {
  type: 'unit_conversion',
  uid: 'bridges',
  tasks: [
    {
      kind: 'gap',
      who: 'fox',
      goal: 2500,
      mark: [
        { count: 2, unit: 'm' },
        { count: 50, unit: 'cm' },
      ],
      pieces: [
        { size: 2000, mark: [{ count: 2, unit: 'm' }] },
        { size: 20, mark: [{ count: 2, unit: 'cm' }] },
        { size: 500, mark: [{ count: 50, unit: 'cm' }] },
        { size: 1000, mark: [{ count: 1, unit: 'm' }] },
      ],
    },
    {
      kind: 'trough',
      who: 'duck',
      goal: 2000,
      mark: [{ count: 2, unit: 'l' }],
      pieces: [
        { size: 1000, mark: [{ count: 1, unit: 'l' }] },
        { size: 1000, mark: [{ count: 1000, unit: 'ml' }] },
      ],
    },
    {
      kind: 'load',
      carts: false,
      goal: 4000,
      mark: [{ count: 4, unit: 'kg' }],
      pieces: [
        { who: 'fox', size: 3000, mark: [{ count: 3, unit: 'kg' }] },
        { who: 'owl', size: 2000, mark: [{ count: 2000, unit: 'g' }] },
        { who: 'mouse', size: 20, mark: [{ count: 20, unit: 'g' }] },
      ],
    },
  ],
};

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const show = (tasks = problem.tasks) => {
  const view = (more = {}) => (
    <UnitConversionView
      problem={{ ...problem, tasks }}
      onAnswer={onAnswer}
      soundEnabled
      stars={9}
      spendStars={spendStars}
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
const pick = (name: string) => screen.getByRole('button', { name });
const tap = (...names: string[]) => names.forEach((name) => fireEvent.click(pick(name)));
const said = () => screen.getByRole('status').textContent;
const herd = () => show(problem.tasks.slice(2));

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
});
afterEach(() => vi.useRealTimers());

describe('UnitConversionView', () => {
  it('says how long the bridge has to be, and lets who waits over one that fits', () => {
    show();
    expect(said()).toBe(
      'Ehita täpselt nii pikk sild! Pane palgid silla kohale. Sildil on: 2 meetrit 50 sentimeetrit',
    );
    tap('2 meetrit');
    expect(pick('2 meetrit')).toHaveAttribute('aria-pressed', 'true');
    expect(onAnswer).not.toHaveBeenCalled();
    tap('50 sentimeetrit');
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false, item: 'gap 2 m 50 cm' }]]);
    expect(said()).toBe('Täpselt paras!');
    // Nothing more is laid on it while somebody crosses.
    tap('1 meeter');
    expect(onAnswer).toHaveBeenCalledTimes(1);
    wait(3100);
    expect(said()).toBe('Täida küna täpselt jooneni! Sildil on: 2 liitrit');
  });

  it('takes a log back for nothing, and drops one that is too long for a life', () => {
    show();
    tap('2 meetrit', '2 sentimeetrit', '2 sentimeetrit');
    expect(pick('2 sentimeetrit')).toHaveAttribute('aria-pressed', 'false');
    expect(onAnswer).not.toHaveBeenCalled();
    tap('1 meeter');
    expect(onAnswer.mock.calls).toEqual([[false, { item: 'gap 2 m 50 cm' }]]);
    expect(said()).toBe('50\u00a0cm liiga pikk!');
    wait(1400);
    expect(playSound).toHaveBeenCalledWith('splash', true);
    wait(800);
    expect(pick('1 meeter')).toHaveAttribute('aria-pressed', 'false');
    expect(pick('2 meetrit')).toHaveAttribute('aria-pressed', 'true');
    tap('50 sentimeetrit');
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true, item: 'gap 2 m 50 cm' });
  });

  it('costs one life for one gap, however many logs were too long for it', () => {
    show();
    tap('2 meetrit', '1 meeter');
    wait(2200);
    tap('1 meeter');
    wait(2200);
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(usePlaySessionStore.getState().misses).toBe(1);
  });

  it('costs a life each time a load breaks the bridge', () => {
    herd();
    for (const times of [1, 2]) {
      tap('rebane, 3 kilogrammi', 'öökull, 2000 grammi');
      expect(onAnswer).toHaveBeenCalledTimes(times);
      wait(2200);
    }
  });

  it('marks the log to take back where nothing that is left goes with those laid', () => {
    show();
    const marked = () => document.querySelectorAll('[data-nudge]').length;
    tap('2 sentimeetrit');
    expect(marked()).toBe(0);
    tap('2 meetrit');
    expect(marked()).toBeGreaterThan(0);
    tap('2 sentimeetrit');
    expect(marked()).toBe(0);
  });

  it('fills the trough and gives who waited a drink', () => {
    show(problem.tasks.slice(1));
    tap('1 liiter', '1000 milliliitrit');
    expect(said()).toBe('Täpselt täis!');
    wait(1200);
    expect(said()).toBe('Täpselt täis!');
    wait(2100);
    expect(said()).toContain('Vii kõik loomad kahe käiguga üle silla!');
  });

  it('takes a herd over in two trips', () => {
    herd();
    const go = () => screen.getByTestId('bridge-go');
    expect(go()).toBeDisabled();
    tap('rebane, 3 kilogrammi', 'hiir, 20 grammi');
    fireEvent.click(go());
    wait(3100);
    expect(screen.queryByRole('button', { name: 'rebane, 3 kilogrammi' })).toBeNull();
    expect(said()).toBe('Nüüd kõik ülejäänud! Sildil on: 4 kilogrammi');
    expect(onAnswer).not.toHaveBeenCalled();
    tap('öökull, 2000 grammi');
    fireEvent.click(go());
    wait(3100);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false, item: 'load 4 kg' }]]);
    expect(said()).toBe('Kõik said üle silla!');
  });

  it('breaks under too much, and everybody is back on the shore', () => {
    herd();
    tap('hiir, 20 grammi');
    fireEvent.click(screen.getByTestId('bridge-go'));
    wait(3100);
    // Now the rest cannot make it, so the whole herd starts again.
    tap('rebane, 3 kilogrammi', 'öökull, 2000 grammi');
    expect(said()).toBe('1\u00a0kg liiga raske!');
    expect(onAnswer.mock.calls).toEqual([[false, { item: 'load 4 kg' }]]);
    wait(2100);
    expect(pick('hiir, 20 grammi')).toHaveAttribute('aria-pressed', 'false');
    expect(said()).toContain('Vii kõik loomad kahe käiguga üle silla!');
  });

  it('counts whoever is left behind after the second trip as a miss', () => {
    herd();
    tap('hiir, 20 grammi');
    fireEvent.click(screen.getByTestId('bridge-go'));
    wait(3100);
    tap('rebane, 3 kilogrammi');
    fireEvent.click(screen.getByTestId('bridge-go'));
    wait(3100);
    expect(said()).toBe('Keegi jäi maha. Alusta uuesti!');
    expect(onAnswer.mock.calls).toEqual([[false, { item: 'load 4 kg' }]]);
    wait(2400);
    expect(pick('hiir, 20 grammi')).toBeInTheDocument();
  });

  it('shows for a star how much is missing, and keeps it true', () => {
    show();
    tap('2 meetrit');
    takeHint('show_rest');
    expect(spendStars).toHaveBeenCalledWith(1);
    expect(said()).toContain('Puudu on veel 50\u00a0cm.');
    tap('2 meetrit');
    expect(said()).toContain('Puudu on veel 2\u00a0m 50\u00a0cm.');
  });

  it('goes on where a round was left: what was right is over, what was too much is mended', () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 8 }) });
    const comeBack = () => {
      cleanup();
      show();
    };
    show();
    tap('2 meetrit', '1 meeter');
    comeBack();
    expect(said()).toContain('Ehita täpselt nii pikk sild!');
    expect(pick('2 meetrit')).toHaveAttribute('aria-pressed', 'true');
    expect(pick('1 meeter')).toHaveAttribute('aria-pressed', 'false');
    tap('50 sentimeetrit');
    comeBack();
    tap('1 liiter');
    comeBack();
    expect(pick('1 liiter')).toHaveAttribute('aria-pressed', 'true');
    tap('1000 milliliitrit');
    comeBack();
    tap('rebane, 3 kilogrammi', 'hiir, 20 grammi');
    fireEvent.click(screen.getByTestId('bridge-go'));
    comeBack();
    expect(pick('hiir, 20 grammi')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('bridge-go')).toBeEnabled();
  });

  it('shows a new child a log that fits, and where it goes', () => {
    usePlaySessionStore.setState({ firstMove: true });
    show();
    expect(pick('2 meetrit')).toHaveAttribute('data-first-move', 'from');
    expect(document.querySelectorAll('[data-first-move="from"]')).toHaveLength(1);
    expect(document.querySelectorAll('[data-first-move="to"]')).toHaveLength(1);
  });

  it('takes a log that is dragged to the bridge, not one let go on the shore', () => {
    show();
    const log = pick('2 meetrit');
    Object.assign(log, { setPointerCapture: vi.fn() });
    const drag = (dy: number) => {
      fireEvent.pointerDown(log, { pointerId: 1, button: 0, clientX: 100, clientY: 500 });
      fireEvent.pointerMove(log, { pointerId: 1, clientX: 100, clientY: 500 + dy });
      fireEvent.pointerUp(log, { pointerId: 1, clientX: 100, clientY: 500 + dy });
      fireEvent.click(log);
    };
    drag(-12);
    expect(log).toHaveAttribute('aria-pressed', 'false');
    drag(-320);
    expect(log).toHaveAttribute('aria-pressed', 'true');
  });

  it('waits under a sheet, and stays as it is once the round is lost', () => {
    const again = show();
    tap('2 meetrit', '1 meeter');
    again({ paused: true });
    wait(5000);
    expect(said()).toBe('50\u00a0cm liiga pikk!');
    act(() =>
      usePlaySessionStore.setState({
        round: { ...createRound({ kind: 'tasks', size: 8 }), lives: 0, status: 'lost' },
      }),
    );
    again({ paused: false });
    wait(5000);
    expect(said()).toBe('50\u00a0cm liiga pikk!');
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import type { TimeMatchProblem } from '../../../types/game';
import { TimeMatchView } from '../View';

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

const problem: TimeMatchProblem = {
  type: 'time_match',
  uid: 'day',
  style: 'words',
  minutes: [0, 30],
  step: 30,
  start: 10 * 60,
  events: [
    { id: 'soup', at: 11 * 60 + 30 },
    { id: 'bear', at: 20 * 60 },
    { id: 'rooster', at: 6 * 60 },
    { id: 'owl', at: 21 * 60 + 30 },
    { id: 'duck', at: 9 * 60 },
  ],
  stops: [0, 0, 0, 0, 0],
  pace: 25,
  showsGoal: false,
};

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const show = (task = problem) => {
  const view = (more = {}) => (
    <TimeMatchView
      problem={task}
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
const dial = () => screen.getByTestId('day-dial');
const said = () => screen.getByRole('status').textContent;
/** Turns by whole and half hours with the arrow keys and lets go. */
const turn = (hours: number, halves = 0) => {
  const by = (key: string, times: number) => {
    for (let i = 0; i < times; i++) fireEvent.keyDown(dial(), { key });
  };
  by(hours < 0 ? 'ArrowDown' : 'ArrowUp', Math.abs(hours));
  by(halves < 0 ? 'ArrowLeft' : 'ArrowRight', Math.abs(halves));
  fireEvent.keyDown(dial(), { key: 'Enter' });
};
const setDay = () => {
  turn(1, 1);
  wait(2300);
  turn(8, 1);
  wait(2300);
  turn(10);
  wait(2300);
  turn(-9, 1);
  wait(2300);
  turn(-12, -1);
  wait(2300);
};
/** From dawn to half past seven, the first time asked for. */
const TO_GOAL_MS = 6000;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
});
afterEach(() => vi.useRealTimers());

describe('TimeMatchView', () => {
  it('has the thing happen when the hands are right', () => {
    show();
    expect(said()).toBe('Supp saab valmis kell pool kaksteist päeval. Keera kella osuteid.');
    expect(dial()).toHaveAttribute('aria-valuetext', 'kell kümme hommikul');
    turn(1, 1);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false, item: '690' }]]);
    expect(said()).toBe('Supp saab valmis!');
    wait(2300);
    expect(said()).toBe('Karu läheb telki magama kell kaheksa õhtul.');
  });

  it('says what the clock shows at a wrong time, which costs nothing', () => {
    show();
    turn(1);
    expect(said()).toContain('Praegu on kell üksteist.');
    turn(1);
    expect(onAnswer).not.toHaveBeenCalled();
    turn(0, -1);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: true, item: '690' }]]);
  });

  it('tells the right hands from the right half of the day', () => {
    show();
    turn(-10, -1);
    expect(said()).toContain('Osutid on õigesti, aga praegu on öö. Keera edasi!');
    expect(onAnswer).not.toHaveBeenCalled();
    // On its way round, not a wrong try, however often.
    turn(-12);
    turn(12);
    turn(12);
    turn(12);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false, item: '690' }]]);
  });

  it('says the time to a screen reader as the keys turn it', () => {
    show();
    fireEvent.keyDown(dial(), { key: 'ArrowUp' });
    fireEvent.keyDown(dial(), { key: 'ArrowRight' });
    expect(dial()).toHaveAttribute('aria-valuetext', 'kell pool kaksteist päeval');
    expect(dial()).toHaveAttribute('aria-valuenow', '690');
  });

  it('turns the hand under a finger, and reads the clock when it is let go', () => {
    show();
    Object.assign(dial(), { setPointerCapture: vi.fn() });
    vi.spyOn(dial(), 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 200));
    // The long hand from twelve to six, and then the short one by an hour.
    fireEvent.pointerDown(dial(), { clientX: 100, clientY: 10 });
    fireEvent.pointerMove(dial(), { clientX: 190, clientY: 100 });
    fireEvent.pointerMove(dial(), { clientX: 100, clientY: 190 });
    fireEvent.pointerUp(dial());
    expect(said()).toContain('Praegu on kell pool üksteist.');
    // A press that turns nothing is no try, and a palm beside the finger does nothing.
    fireEvent.pointerDown(dial(), { pointerId: 1, clientX: 100, clientY: 190 });
    fireEvent.pointerDown(dial(), { pointerId: 2, clientX: 10, clientY: 100 });
    fireEvent.pointerMove(dial(), { pointerId: 2, clientX: 100, clientY: 10 });
    fireEvent.pointerUp(dial(), { pointerId: 2 });
    fireEvent.pointerUp(dial(), { pointerId: 1 });
    turn(1);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false, item: '690' }]]);
  });

  it('shows the day as a film that a tap skips, then lets the clock be stopped in time', () => {
    show();
    setDay();
    expect(onAnswer).toHaveBeenCalledTimes(5);
    expect(said()).toContain('Vaata, mis täna metsas juhtus!');
    wait(2300);
    // From dawn: the rooster first.
    expect(said()).toContain('Kukk kireb!');
    fireEvent.click(screen.getByTestId('day-skip'));
    expect(said()).toBe('Nüüd jookseb kell ise!');
    wait(1700);
    expect(said()).toBe('Peata kell, kui on pool kaheksa! Vajuta kella peale.');
    wait(TO_GOAL_MS);
    fireEvent.pointerDown(dial());
    expect(onAnswer).toHaveBeenCalledTimes(6);
    expect(onAnswer).toHaveBeenLastCalledWith(true);
    expect(said()).toMatch(/^(Täpselt|Väga täpne)!$/);
    // The finger lets go only when the clock runs again: that stops nothing.
    wait(2400);
    fireEvent.click(dial(), { detail: 1 });
    expect(onAnswer).toHaveBeenCalledTimes(6);
    // A key's press does.
    fireEvent.click(dial());
    expect(onAnswer).toHaveBeenCalledTimes(7);
  });

  it('lets the whole film run to the clock that runs by itself', () => {
    show();
    setDay();
    wait(20_000);
    expect(said()).toContain('Peata kell');
  });

  it('takes a life for a clock stopped far too early, and asks for another time', () => {
    show();
    setDay();
    fireEvent.click(screen.getByTestId('day-skip'));
    wait(1700);
    fireEvent.pointerDown(dial());
    expect(onAnswer).toHaveBeenLastCalledWith(false);
    expect(said()).toMatch(/^Mööda läks! Peatasid 1\d\d minutit liiga vara\.$/);
    wait(2400);
    expect(said()).toMatch(/^Peata kell/);
  });

  it('shows on a small clock where the hands go, at the first levels and on a first task', () => {
    const goal = () => screen.queryByTestId('day-goal');
    show();
    expect(goal()).toBeNull();
    cleanup();
    usePlaySessionStore.setState({ firstMove: true });
    show();
    expect(goal()).not.toBeNull();
    cleanup();
    usePlaySessionStore.setState({ firstMove: false });
    show({ ...problem, showsGoal: true });
    expect(goal()!.style.getPropertyValue('--minute')).toBe('180deg');
    turn(1, 1);
    // What was asked is done.
    expect(goal()).toBeNull();
  });

  it('shows on the running clock where to stop it, at the first levels alone', () => {
    const waits = () => screen.queryByTestId('day-waits');
    for (const showsGoal of [true, false]) {
      show({ ...problem, showsGoal });
      setDay();
      expect(waits()).toBeNull();
      fireEvent.click(screen.getByTestId('day-skip'));
      wait(1700);
      expect(waits() !== null).toBe(showsGoal);
      cleanup();
    }
  });

  it('sets the hour for a star, and the minutes stay the child’s', () => {
    show();
    takeHint('set_hour');
    expect(spendStars).toHaveBeenCalledWith(1);
    expect(hintsOffered()).toEqual([]);
    // The hands are on their way.
    turn(1);
    wait(700);
    expect(onAnswer).not.toHaveBeenCalled();
    turn(0, 1);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false, item: '690' }]]);
    wait(2300);
    // Half past eleven becomes half past eight: the minutes are left to the child.
    takeHint('set_hour');
    wait(700);
    expect(onAnswer).toHaveBeenCalledTimes(1);
    turn(0, -1);
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: false, item: '480' });
  });

  it('gives no first try where the hint set it all, and is off where the hour is right', () => {
    show();
    turn(0, 1);
    takeHint('set_hour');
    wait(700);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: true, item: '690' }]]);
    wait(2300);
    turn(9);
    expect(said()).toContain('Praegu on kell pool üheksa.');
    expect(hintsOffered()).toEqual([]);
    expect(spendStars).toHaveBeenCalledTimes(1);
  });

  it('holds still under a sheet', () => {
    const change = show();
    change({ paused: true });
    turn(1, 1);
    expect(onAnswer).not.toHaveBeenCalled();
    change({ paused: false });
    turn(1, 1);
    expect(onAnswer).toHaveBeenCalledTimes(1);
    change({ paused: true });
    wait(20_000);
    expect(said()).toBe('Supp saab valmis!');
  });

  it('stops the film and the running clock under a sheet too', () => {
    const change = show();
    setDay();
    const now = () => document.querySelector<HTMLElement>('[style*="--night"]')!.style.cssText;
    change({ paused: true });
    const film = now();
    wait(5000);
    expect(now()).toBe(film);
    change({ paused: false });
    fireEvent.click(screen.getByTestId('day-skip'));
    wait(2500);
    change({ paused: true });
    const run = now();
    wait(5000);
    fireEvent.pointerDown(dial());
    expect(now()).toBe(run);
    expect(onAnswer).toHaveBeenCalledTimes(5);
    change({ paused: false });
    wait(1000);
    expect(now()).not.toBe(run);
  });

  it('says how much too late, and stays as it is once the round is lost', () => {
    show();
    setDay();
    fireEvent.click(screen.getByTestId('day-skip'));
    // An hour past half past seven.
    wait(1700 + TO_GOAL_MS + 2600);
    usePlaySessionStore.setState({ round: { status: 'lost' } as never });
    fireEvent.pointerDown(dial());
    expect(said()).toMatch(/liiga hilja/);
    wait(5000);
    expect(said()).toMatch(/liiga hilja/);
  });

  it('goes from one thing to the next without turning the day, for less motion', () => {
    const media = vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as never);
    show();
    setDay();
    wait(100);
    expect(said()).toContain('Kukk kireb!');
    wait(5 * 1500);
    expect(said()).toBe('Nüüd jookseb kell ise!');
    media.mockRestore();
  });
});

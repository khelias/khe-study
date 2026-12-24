import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, renderHook } from '@testing-library/react';
import { useStillFor } from '../useStillFor';

describe('useStillFor', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const wait = (ms: number) =>
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  const start = () =>
    renderHook(({ waits, task }) => useStillFor({ nudge: 1000, lamp: 3000 }, waits, task), {
      initialProps: { waits: true, task: 'one' },
    });

  it('is true once nothing has been touched for so long, and not after a touch', () => {
    const { result } = start();
    wait(900);
    fireEvent.pointerDown(document.body);
    wait(900);
    expect(result.current.nudge).toBe(false);
    wait(200);
    expect(result.current.nudge).toBe(true);
    fireEvent.keyDown(document.body, { key: 'ArrowUp' });
    expect(result.current.nudge).toBe(false);
  });

  it('takes a mouse that moves for a touch, and calls the lamp after the hand', () => {
    const { result } = start();
    wait(1000);
    expect(result.current).toEqual({ nudge: true, lamp: false });
    wait(2000);
    expect(result.current).toEqual({ nudge: true, lamp: true });
    fireEvent.pointerMove(document.body);
    expect(result.current).toEqual({ nudge: false, lamp: false });
    wait(3000);
    expect(result.current).toEqual({ nudge: true, lamp: true });
  });

  it('counts anew on another task, and not while the game waits', () => {
    const { result, rerender } = start();
    wait(1000);
    rerender({ waits: true, task: 'two' });
    expect(result.current.nudge).toBe(false);
    wait(1000);
    expect(result.current.nudge).toBe(true);
    rerender({ waits: false, task: 'two' });
    wait(5000);
    expect(result.current.nudge).toBe(false);
  });
});

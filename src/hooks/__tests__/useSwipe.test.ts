import { act, renderHook } from '@testing-library/react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { SWIPE_THRESHOLD_PX, useSwipe } from '../useSwipe';

const pointer = (x: number, y: number, pointerId = 1) =>
  ({ clientX: x, clientY: y, pointerId }) as ReactPointerEvent;

const drag = (
  handlers: ReturnType<typeof useSwipe>,
  from: [number, number],
  to: [number, number],
): void => {
  act(() => handlers.onPointerDown(pointer(...from)));
  act(() => handlers.onPointerMove(pointer(...to)));
  act(() => handlers.onPointerUp(pointer(...to)));
};

describe('useSwipe', () => {
  it.each([
    ['RIGHT', [100, 100], [100 + SWIPE_THRESHOLD_PX + 6, 104]],
    ['LEFT', [100, 100], [100 - SWIPE_THRESHOLD_PX - 6, 96]],
    ['DOWN', [100, 100], [104, 100 + SWIPE_THRESHOLD_PX + 6]],
    ['UP', [100, 100], [96, 100 - SWIPE_THRESHOLD_PX - 6]],
  ] as const)('reads a drag as a swipe %s', (direction, from, to) => {
    const onSwipe = vi.fn();
    const onTap = vi.fn();
    const { result } = renderHook(() => useSwipe(onSwipe, onTap));

    drag(result.current, [...from], [...to]);

    expect(onSwipe).toHaveBeenCalledOnce();
    expect(onSwipe).toHaveBeenCalledWith(direction);
    expect(onTap).not.toHaveBeenCalled();
  });

  it('ignores a short drag and counts it as a tap', () => {
    const onSwipe = vi.fn();
    const onTap = vi.fn();
    const { result } = renderHook(() => useSwipe(onSwipe, onTap));

    drag(result.current, [100, 100], [100 + SWIPE_THRESHOLD_PX - 1, 100]);

    expect(onSwipe).not.toHaveBeenCalled();
    expect(onTap).toHaveBeenCalledOnce();
  });

  it('starts the next swipe from where the last one fired', () => {
    const onSwipe = vi.fn();
    const { result } = renderHook(() => useSwipe(onSwipe));

    act(() => result.current.onPointerDown(pointer(100, 100)));
    act(() => result.current.onPointerMove(pointer(140, 100)));
    act(() => result.current.onPointerMove(pointer(140, 140)));

    expect(onSwipe.mock.calls).toEqual([['RIGHT'], ['DOWN']]);
  });

  it('ignores another finger and a cancelled touch', () => {
    const onSwipe = vi.fn();
    const onTap = vi.fn();
    const { result } = renderHook(() => useSwipe(onSwipe, onTap));

    act(() => result.current.onPointerDown(pointer(100, 100, 1)));
    act(() => result.current.onPointerMove(pointer(200, 100, 2)));
    expect(onSwipe).not.toHaveBeenCalled();

    act(() => result.current.onPointerCancel(pointer(100, 100, 1)));
    act(() => result.current.onPointerUp(pointer(100, 100, 1)));
    expect(onTap).not.toHaveBeenCalled();
  });
});

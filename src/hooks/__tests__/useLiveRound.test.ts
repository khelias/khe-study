import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useLiveRound } from '../useLiveRound';

interface World {
  field: { width: number; height: number };
}

const round = () =>
  renderHook(() =>
    useLiveRound<World, number, object>({
      problem: { uid: `live-${Math.random()}`, seed: 1 },
      ready: true,
      paused: false,
      more: {},
      fresh: (field) => ({ field }),
      refit: () => undefined,
      begun: () => false,
      byKeys: (x) => Math.sign(x),
      tick: () => undefined,
      paint: () => undefined,
    }),
  );

const press = (type: 'keydown' | 'keyup') => {
  act(() => {
    window.dispatchEvent(new KeyboardEvent(type, { code: 'ArrowRight' }));
  });
};

describe('a live round led by the arrow keys', () => {
  it('goes while a key is held and stops when it is let go', () => {
    const { result } = round();
    act(() => result.current.meet({ width: 300, height: 400 }));
    press('keydown');
    expect(result.current.aimRef.current).toBe(1);
    expect(result.current.shown?.started).toBe(true);
    press('keyup');
    expect(result.current.aimRef.current).toBe(0);
  });

  it('waits when another window is taken while a key is held', () => {
    const { result } = round();
    act(() => result.current.meet({ width: 300, height: 400 }));
    press('keydown');
    act(() => {
      window.dispatchEvent(new Event('blur'));
    });
    expect(result.current.aimRef.current).toBeNull();
    expect(result.current.shown?.started).toBe(false);
    // The key let go in the other window never comes back here; the next press leads anew.
    press('keydown');
    expect(result.current.aimRef.current).toBe(1);
  });
});

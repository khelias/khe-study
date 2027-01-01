import { fireEvent, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCloseRequest } from '../useCloseRequest';

/** The browser's own: a request to close goes to the newest one that is open, which is spent by it. */
const open: FakeWatcher[] = [];
class FakeWatcher {
  onclose: (() => void) | null = null;
  constructor() {
    open.push(this);
  }
  destroy() {
    const at = open.indexOf(this);
    if (at >= 0) open.splice(at, 1);
  }
}
const back = () => open.pop()?.onclose?.();

describe('a request to close', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    open.length = 0;
  });

  it('closes the newest window alone, and is heard no more after it', () => {
    vi.stubGlobal('CloseWatcher', FakeWatcher);
    const [under, over] = [vi.fn(), vi.fn()];
    const first = renderHook(() => useCloseRequest(under));
    const second = renderHook(() => useCloseRequest(over));
    back();
    expect(over).toHaveBeenCalledTimes(1);
    expect(under).not.toHaveBeenCalled();
    second.unmount();
    back();
    expect(under).toHaveBeenCalledTimes(1);
    first.unmount();
    expect(open).toHaveLength(0);
  });

  it('goes back a step at a time in a window that stays', () => {
    vi.stubGlobal('CloseWatcher', FakeWatcher);
    const [page, book] = [vi.fn(), vi.fn()];
    const { rerender } = renderHook(({ close }) => useCloseRequest(close), {
      initialProps: { close: page },
    });
    back();
    rerender({ close: book });
    back();
    expect(page).toHaveBeenCalledTimes(1);
    expect(book).toHaveBeenCalledTimes(1);
  });

  it('is Esc where the browser has no such thing, and nothing for a window that stays open', () => {
    const close = vi.fn();
    const { rerender } = renderHook(({ on }) => useCloseRequest(on ? close : undefined), {
      initialProps: { on: true },
    });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(close).toHaveBeenCalledTimes(1);
    rerender({ on: false });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(close).toHaveBeenCalledTimes(1);
  });
});

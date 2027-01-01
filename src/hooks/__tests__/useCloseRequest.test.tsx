import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../i18n';
import { useCloseRequest } from '../useCloseRequest';

/** The browser's history, which this DOM only keeps the newest entry of. */
const entries: { state: unknown; href: string }[] = [];
const write = window.history.replaceState.bind(window.history);
function keepHistory() {
  entries.splice(0, Infinity, { state: window.history.state, href: location.href });
  vi.spyOn(window.history, 'pushState').mockImplementation((state, _title, to) => {
    write(state, '', to ?? location.href);
    entries.push({ state, href: location.href });
  });
  vi.spyOn(window.history, 'replaceState').mockImplementation((state, _title, to) => {
    write(state, '', to ?? location.href);
    entries[entries.length - 1] = { state, href: location.href };
  });
}
/** The phone's "Back". */
const back = () =>
  act(() => {
    entries.pop();
    const entry = entries[entries.length - 1];
    write(entry?.state, '', entry?.href);
    window.dispatchEvent(new PopStateEvent('popstate', { state: entry?.state }));
  });
const esc = () => fireEvent.keyDown(window, { key: 'Escape' });

describe('a request to close', () => {
  beforeEach(keepHistory);
  afterEach(() => {
    vi.restoreAllMocks();
    setLocale('et');
  });

  for (const [way, ask] of [
    ['"Back"', back],
    ['Esc', esc],
  ] as const) {
    it(`closes the newest window alone by ${way}`, () => {
      const [under, over] = [vi.fn(), vi.fn()];
      const first = renderHook(() => useCloseRequest(under));
      const second = renderHook(() => useCloseRequest(over));
      ask();
      expect(over).toHaveBeenCalledTimes(1);
      expect(under).not.toHaveBeenCalled();
      second.unmount();
      ask();
      expect(under).toHaveBeenCalledTimes(1);
      first.unmount();
    });

    it(`goes back a step at a time in a window that has a page open, by ${way}`, () => {
      const [page, book] = [vi.fn(), vi.fn()];
      const { rerender, unmount } = renderHook(
        ({ reading }) => {
          useCloseRequest(book);
          useCloseRequest(reading ? page : undefined);
        },
        { initialProps: { reading: true } },
      );
      ask();
      expect(page).toHaveBeenCalledTimes(1);
      expect(book).not.toHaveBeenCalled();
      rerender({ reading: false });
      ask();
      expect(page).toHaveBeenCalledTimes(1);
      expect(book).toHaveBeenCalledTimes(1);
      unmount();
    });
  }

  it('is nothing for a window that stays open', () => {
    const { unmount } = renderHook(() => useCloseRequest(undefined));
    esc();
    expect(entries).toHaveLength(1);
    unmount();
  });

  it('keeps the language that was chosen in the window', () => {
    setLocale('et');
    const { unmount } = renderHook(() => useCloseRequest(vi.fn()));
    act(() => setLocale('en'));
    back();
    expect(window.location.search).toContain('lang=en');
    unmount();
  });
});

import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Alive } from '../Alive';
import { HeldContext } from '../held';

const frameOf = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-frame]')?.dataset.frame;
const pass = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

const calmly = (calm: boolean) =>
  vi.stubGlobal('matchMedia', () => ({
    matches: calm,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));

describe('Alive', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    calmly(false);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('turns its frames, and the clock stops with the last piece', () => {
    const { container, unmount } = render(<Alive url="bat.webp" frames={8} />);
    expect(frameOf(container)).toBe('0');
    pass(120);
    expect(frameOf(container)).toBe('1');
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('needs no clock for one that only stands', () => {
    const { container } = render(<Alive url="squirrel.webp" frames={10} act="stand" />);
    expect(vi.getTimerCount()).toBe(0);
    expect(frameOf(container)).toBe('0');
  });

  it('stands still under a sheet and goes on from there', () => {
    const at = (held: boolean) => (
      <HeldContext value={held}>
        <Alive url="bat.webp" frames={8} />
      </HeldContext>
    );
    const { container, rerender } = render(at(false));
    pass(200);
    const before = frameOf(container);
    rerender(at(true));
    pass(400);
    expect(frameOf(container)).toBe(before);
    rerender(at(false));
    pass(80);
    expect(frameOf(container)).toBe(String(Number(before) + 1));
  });

  it('does not run while the page is out of sight', () => {
    const { container } = render(<Alive url="bat.webp" frames={8} />);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    pass(400);
    expect(frameOf(container)).toBe('0');
    vi.restoreAllMocks();
  });

  it('rests for whoever asks for less motion, and still sleeps', () => {
    calmly(true);
    const { container, rerender } = render(<Alive url="bear.webp" frames={10} act="sing" />);
    pass(5000);
    expect(frameOf(container)).toBe('0');
    rerender(<Alive url="bear.webp" frames={10} act="sleep" />);
    expect(frameOf(container)).toBe('1');
  });
});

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

const decoded = () => act(async () => {});

const FLIES = { frames: 16, columns: 4, goes: 0 };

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
    const { container, unmount } = render(<Alive url="bat.webp" strip={FLIES} />);
    expect(frameOf(container)).toBe('0');
    pass(120);
    expect(frameOf(container)).toBe('4');
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('needs no clock for one that only stands', () => {
    const { container } = render(<Alive url="squirrel.webp" strip={{ frames: 11 }} act="stand" />);
    expect(vi.getTimerCount()).toBe(0);
    expect(frameOf(container)).toBe('0');
  });

  it('stands still under a sheet and goes on from there', () => {
    const at = (held: boolean) => (
      <HeldContext value={held}>
        <Alive url="bat.webp" strip={FLIES} />
      </HeldContext>
    );
    const { container, rerender } = render(at(false));
    pass(120);
    const before = frameOf(container);
    rerender(at(true));
    pass(400);
    expect(frameOf(container)).toBe(before);
    rerender(at(false));
    pass(80);
    expect(frameOf(container)).toBe(String(Number(before) + 3));
  });

  it('does not run while the page is out of sight', () => {
    const { container } = render(<Alive url="bat.webp" strip={FLIES} />);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    pass(400);
    expect(frameOf(container)).toBe('0');
    vi.restoreAllMocks();
  });

  it('rests for whoever asks for less motion, and still sleeps', () => {
    calmly(true);
    const { container, rerender } = render(
      <Alive url="bear.webp" strip={{ frames: 11 }} act="sing" />,
    );
    pass(5000);
    expect(frameOf(container)).toBe('0');
    rerender(<Alive url="bear.webp" strip={{ frames: 11 }} act="sleep" />);
    expect(frameOf(container)).toBe('1');
  });

  it('goes on with its own act until its next picture is there', async () => {
    const rests = { url: 'bear.avif', strip: { frames: 24, columns: 6 } };
    const eats = { url: 'bear-eat.avif', strip: { frames: 12, columns: 6 } };
    const { container, rerender } = render(<Alive {...rests} act="stand" />);
    rerender(<Alive {...eats} act="meal" />);
    // The meal's frames would be somebody looking round in this one.
    pass(280);
    expect(frameOf(container)).toBe('0');
    await decoded();
    expect(container.innerHTML).toContain('bear-eat');
    pass(280);
    expect(frameOf(container)).toBe('3');
    // And one that sings has no such frames in the picture of the meal.
    rerender(<Alive {...rests} act="sing" />);
    pass(200);
    expect(Number(frameOf(container))).toBeLessThan(12);
    expect(container.innerHTML).toContain('bear-eat');
    await decoded();
    pass(200);
    expect(container.innerHTML).not.toContain('bear-eat');
    expect(frameOf(container)).toBe('13');
  });

  describe('one that goes', () => {
    const rests = { url: 'fox.avif', strip: { frames: 24, columns: 6 } };
    const walks = {
      url: 'fox-walk.avif',
      strip: { frames: 20, columns: 5, goes: 100, rises: 4, wide: 200 },
    };
    let x = 0;
    const box = () => ({ left: x, width: 100 }) as DOMRect;

    beforeEach(() => {
      x = 0;
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(box);
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('steps as far as it comes on the screen', () => {
      const { container } = render(<Alive {...walks} />);
      expect(frameOf(container)).toBe('4');
      // A stride is 100 of its 200 units, so 50 pixels here.
      const comes = (pixels: number) => {
        for (let i = 0; i < 5; i += 1) {
          x += pixels / 5;
          pass(40);
        }
      };
      comes(25);
      expect(frameOf(container)).toBe('12');
      comes(26);
      expect(frameOf(container)).toBe('4');
    });

    it('goes at its own pace where the ground slides past it', () => {
      const { container } = render(<Alive {...walks} />);
      pass(80);
      expect(frameOf(container)).toBe('6');
    });

    it('gets up to go, and sits down when it has come', async () => {
      const { container, rerender } = render(<Alive {...rests} />);
      rerender(<Alive {...walks} />);
      await decoded();
      expect(frameOf(container)).toBe('0');
      pass(120);
      expect(frameOf(container)).toBe('3');
      pass(40);
      expect(Number(frameOf(container))).toBeGreaterThan(3);
      rerender(<Alive {...rests} />);
      await decoded();
      expect(frameOf(container)).toBe('3');
      const picture = () =>
        container.querySelector<HTMLElement>('[data-frame]')!.style.backgroundImage;
      expect(picture()).toContain('fox-walk');
      pass(160);
      expect(frameOf(container)).toBe('0');
      expect(picture()).not.toContain('walk');
      expect(frameOf(container)).toBe('0');
    });

    it('turns about without getting up again, also after it was stopped from sitting down', async () => {
      const back = { ...walks, url: 'fox-walk-right.avif' };
      const { container, rerender } = render(<Alive {...walks} />);
      rerender(<Alive {...rests} />);
      await decoded();
      pass(80);
      rerender(<Alive {...walks} />);
      await decoded();
      rerender(<Alive {...back} />);
      await decoded();
      expect(Number(frameOf(container))).toBeGreaterThanOrEqual(4);
      pass(40);
      expect(Number(frameOf(container))).toBeGreaterThan(4);
    });

    it('sits down where it has come to, not where it set out', async () => {
      const { container, rerender } = render(<Alive {...walks} style={{ left: 10 }} />);
      rerender(<Alive {...walks} style={{ left: 60 }} />);
      rerender(<Alive {...rests} style={{ left: 70 }} />);
      const left = () => (container.firstElementChild as HTMLElement).style.left;
      expect(left()).toBe('60px');
      await decoded();
      expect(left()).toBe('60px');
      pass(200);
      expect(left()).toBe('70px');
    });
  });
});

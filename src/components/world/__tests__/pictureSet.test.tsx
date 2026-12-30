import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { fetchPictureSets, pictureSet } from '../pictureSet';

/** Pictures that load or fail as told; a real browser's `complete` and `naturalWidth` say which. */
const made: FakeImage[] = [];
class FakeImage {
  src = '';
  complete = FakeImage.answers;
  naturalWidth = FakeImage.answers && FakeImage.loads ? 10 : 0;
  constructor() {
    made.push(this);
  }
  static loads = true;
  /** False: the answer is still on its way until `come`. */
  static answers = true;
  private heard: (() => void)[] = [];
  addEventListener = (_: string, listener: () => void) => this.heard.push(listener);
  come() {
    this.complete = true;
    this.naturalWidth = 10;
    this.heard.forEach((listener) => listener());
  }
  decode = () => {
    if (!this.complete) return new Promise<void>((resolve) => this.heard.push(resolve));
    return this.naturalWidth ? Promise.resolve() : Promise.reject(new Error('broken'));
  };
}
const asked = () => made.map(({ src }) => src);
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve)));

beforeEach(() => {
  made.length = 0;
  FakeImage.loads = true;
  FakeImage.answers = true;
  vi.stubGlobal('Image', FakeImage);
});
afterEach(() => vi.unstubAllGlobals());

describe('pictureSet', () => {
  it('is ready without a picture that failed, and asks for it again at the next game', async () => {
    const set = pictureSet([], ['a.webp']);
    FakeImage.loads = false;
    const first = renderHook(() => set.useReady());
    expect(first.result.current).toBe(false);
    await act(async () => {});
    expect(first.result.current).toBe(true);
    expect(set.image('a.webp')).toBeUndefined();

    first.unmount();
    FakeImage.loads = true;
    const second = renderHook(() => set.useReady());
    expect(second.result.current).toBe(true);
    expect(made).toHaveLength(2);
    expect(set.image('a.webp')).toBeDefined();
  });

  it('is fetched ahead a game at a time, the offered ones first', async () => {
    for (const name of ['later', 'offered', 'offered-next']) pictureSet(name, [`${name}.webp`]);
    FakeImage.answers = false;
    let offered = ['offered'];
    const here = vi.fn();
    void fetchPictureSets(() => offered, here);
    await settle();
    expect(asked()).toEqual(['offered.webp']);
    // The child says its class, and other games are on offer.
    offered = ['offered-next'];
    made[0]?.come();
    await settle();
    expect(asked().slice(1)).toEqual(['offered-next.webp']);
    expect(here).not.toHaveBeenCalled();
    made[1]?.come();
    await settle();
    expect(here).toHaveBeenCalledOnce();
    expect(asked()).toHaveLength(3);
    FakeImage.answers = true;
    made.forEach((image) => image.come());
    await settle();
    expect(asked()).toContain('later.webp');
  });

  it('waits with the others until the game the child has opened has its own', async () => {
    const opened = pictureSet('opened', ['opened.webp']);
    pictureSet('other', ['other.webp']);
    FakeImage.answers = false;
    renderHook(() => opened.useReady());
    void fetchPictureSets(() => ['other'], vi.fn());
    await settle();
    expect(asked()).toEqual(['opened.webp']);
    made[0]?.come();
    await settle();
    expect(asked()).toContain('other.webp');
    made.forEach((image) => image.come());
  });

  it('goes on past a picture that never comes, and not past a slow line', async () => {
    pictureSet('slow', ['one.webp', 'two.webp']);
    pictureSet([], ['after.webp']);
    FakeImage.answers = false;
    vi.useFakeTimers();
    void fetchPictureSets(() => ['slow'], vi.fn());
    await vi.advanceTimersByTimeAsync(15_000);
    made[0]?.come();
    await vi.advanceTimersByTimeAsync(15_000);
    expect(asked()).toEqual(['one.webp', 'two.webp']);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(asked()).toHaveLength(3);
    vi.useRealTimers();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { pictureSet } from '../pictureSet';

/** Pictures that load or fail as told; a real browser's `complete` and `naturalWidth` say which. */
const made: FakeImage[] = [];
class FakeImage {
  src = '';
  complete = true;
  naturalWidth = 0;
  constructor() {
    this.naturalWidth = FakeImage.loads ? 10 : 0;
    made.push(this);
  }
  static loads = true;
  decode = () => (this.naturalWidth ? Promise.resolve() : Promise.reject(new Error('broken')));
}

beforeEach(() => {
  made.length = 0;
  vi.stubGlobal('Image', FakeImage);
});
afterEach(() => vi.unstubAllGlobals());

describe('pictureSet', () => {
  it('is ready without a picture that failed, and asks for it again at the next game', async () => {
    const set = pictureSet(['a.webp']);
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
});

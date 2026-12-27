import { readFileSync } from 'node:fs';
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playRecording } from '../../../engine/audio';
import { callOut, useHush } from '../voices';
import lengths from '../voices/voices.json';

vi.mock('../../../engine/audio', () => ({ fetchRecording: vi.fn(), playRecording: vi.fn() }));

describe('a call', () => {
  const stop = vi.fn();
  beforeEach(() => {
    stop.mockClear();
    vi.mocked(playRecording).mockReturnValue(stop);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('comes only from one with a voice', () => {
    expect(callOut('fox', true)).toBe(true);
    expect(callOut('hedgehog-without-a-voice', true)).toBe(false);
  });

  it('ends when the child leaves the screen', () => {
    const { unmount } = renderHook(() => useHush(true));
    callOut('fox', true);
    expect(stop).not.toHaveBeenCalled();
    unmount();
    expect(stop).toHaveBeenCalled();
  });

  it('ends when the sound is turned off or the page put away', () => {
    const { rerender } = renderHook(({ on }) => useHush(on), { initialProps: { on: true } });
    callOut('fox', true);
    rerender({ on: false });
    expect(stop).toHaveBeenCalledTimes(1);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(stop).toHaveBeenCalledTimes(2);
  });
});

describe('the voices', () => {
  it('go out with the author and licence of each recording', () => {
    const text = readFileSync('public/licenses/animal-voices.txt', 'utf8');
    for (const id of Object.keys(lengths))
      expect(text, id).toMatch(
        new RegExp(`^${id}\\n  \\S.*\\n  (public domain|CC.*https.*)\\n  https:`, 'm'),
      );
  });
});

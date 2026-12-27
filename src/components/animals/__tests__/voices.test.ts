import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playRecording } from '../../../engine/audio';
import { callOut, useHush } from '../voices';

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
    expect(callOut('magpie', true)).toBe(true);
    expect(callOut('hedgehog-without-a-voice', true)).toBe(false);
  });

  it('ends when the child leaves the screen', () => {
    const { unmount } = renderHook(() => useHush(true));
    callOut('magpie', true);
    expect(stop).not.toHaveBeenCalled();
    unmount();
    expect(stop).toHaveBeenCalled();
  });

  it('ends when the sound is turned off or the page put away', () => {
    const { rerender } = renderHook(({ on }) => useHush(on), { initialProps: { on: true } });
    callOut('magpie', true);
    rerender({ on: false });
    expect(stop).toHaveBeenCalledTimes(1);
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(stop).toHaveBeenCalledTimes(2);
  });
});

import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playRecording } from '../../../engine/audio';
import { voiceUrl } from '../../../components/animals/voices';
import { useCall } from '../useCall';

vi.mock('../../../engine/audio', async (real) => ({
  ...(await real<typeof import('../../../engine/audio')>()),
  playRecording: vi.fn(() => () => undefined),
}));

describe('a call that waits its turn', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(playRecording).mockClear();
  });
  afterEach(() => vi.useRealTimers());

  it('is not taken over by the one called again meanwhile', () => {
    const { result } = renderHook(() => useCall(true));
    act(() => result.current.call('fox', 450));
    act(() => {
      vi.advanceTimersByTime(200);
    });
    act(() => result.current.callAgain('owl'));
    act(() => {
      vi.advanceTimersByTime(400);
    });
    const heard = vi.mocked(playRecording).mock.calls.map(([url]) => url);
    expect(heard).toEqual([voiceUrl('fox')]);
  });

  it('lets the one called again be heard when nobody waits', () => {
    const { result } = renderHook(() => useCall(true));
    act(() => result.current.callAgain('owl'));
    const heard = vi.mocked(playRecording).mock.calls.map(([url]) => url);
    expect(heard).toEqual([voiceUrl('owl')]);
  });
});

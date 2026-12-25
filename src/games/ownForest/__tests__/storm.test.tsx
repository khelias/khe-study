import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useGameStore } from '../../../stores/gameStore';
import { MissContext } from '../Help';
import { breaksAt } from '../homes';
import { Storm } from '../Storm';

const LEVEL = 3;
let hidden = false;
const show = (is: boolean) => {
  hidden = !is;
  act(() => void document.dispatchEvent(new Event('visibilitychange')));
};
const pass = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000));

describe('the storm', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    hidden = false;
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(390);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(760);
    useGameStore.getState().resetGame();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it(
    'comes no nearer while the app is out of sight, and breaks in its time',
    { timeout: 20_000 },
    async () => {
      const miss = vi.fn();
      const none = () => undefined;
      render(
        <MissContext value={miss}>
          <Storm
            id="badger"
            step={2}
            level={LEVEL}
            first={false}
            soundEnabled={false}
            onAgain={none}
            onQuit={none}
            onHelped={none}
          />
        </MissContext>,
      );
      await pass(7);
      expect(screen.getByRole('status')).toBeInTheDocument();
      show(false);
      await pass(breaksAt(LEVEL) * 3);
      expect(miss).not.toHaveBeenCalled();
      show(true);
      await pass(breaksAt(LEVEL) - 10);
      expect(miss).not.toHaveBeenCalled();
      await pass(11);
      expect(miss).toHaveBeenCalledTimes(1);
    },
  );
});

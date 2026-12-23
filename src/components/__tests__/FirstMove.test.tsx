import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FirstMove } from '../FirstMove';
import { markFirst } from '../markFirst';
import { usePlaySessionStore } from '../../stores/playSessionStore';

const show = (ends: React.ReactNode, paused = false) => {
  render(
    <>
      <div data-stage="immersive" data-testid="stage">
        {ends}
      </div>
      <button type="button">menu</button>
      <FirstMove paused={paused} />
    </>,
  );
  act(() => {
    vi.advanceTimersByTime(300);
  });
};
const hand = () => screen.queryByTestId('first-move');

describe('FirstMove', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePlaySessionStore.setState({ firstMove: true });
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    usePlaySessionStore.setState({ firstMove: false });
  });

  it('shows the hand until the child touches the game', () => {
    show(<span {...markFirst(true)} />);
    expect(hand()).not.toBeNull();
    fireEvent.pointerDown(screen.getByText('menu'));
    expect(hand()).not.toBeNull();
    fireEvent.pointerDown(screen.getByTestId('stage'));
    expect(hand()).toBeNull();
    expect(usePlaySessionStore.getState().firstMove).toBe(false);
  });

  it('goes at a key the game hears with nothing in focus, not at a step through the page', () => {
    show(<span {...markFirst(true)} />);
    fireEvent.keyDown(document.body, { key: 'Tab' });
    expect(hand()).not.toBeNull();
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    expect(hand()).toBeNull();
  });

  it('shows none where the game marks nothing, or while it waits', () => {
    show(<span {...markFirst(false)} />);
    expect(hand()).toBeNull();
    cleanup();
    show(<span {...markFirst(true)} />, true);
    expect(hand()).toBeNull();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FirstMove, Nudge } from '../FirstMove';
import { markAsked, markFirst, markNudge } from '../markFirst';
import { learnerMeta } from '../../test/utils';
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

  it('stays for the next tap of a move that has several, and notes the move once it is over', () => {
    usePlaySessionStore.setState({ gameType: 'robo_path' });
    show(<span {...markFirst(true, 'from', true)} />);
    fireEvent.pointerDown(screen.getByTestId('stage'));
    expect(hand()).not.toBeNull();
    expect(learnerMeta().movesShown).not.toContain('robo_path');
    cleanup();
    show(<span {...markFirst(true)} />);
    fireEvent.pointerDown(screen.getByTestId('stage'));
    expect(hand()).toBeNull();
    expect(learnerMeta().movesShown).toContain('robo_path');
  });

  it('comes still after a touch that was too early for it', () => {
    usePlaySessionStore.setState({ gameType: 'picture_pairs' });
    show(<span {...markFirst(false)} />);
    fireEvent.pointerDown(screen.getByTestId('stage'));
    expect(usePlaySessionStore.getState().firstMove).toBe(true);
    expect(learnerMeta().movesShown).not.toContain('picture_pairs');
  });

  it('dims everything but the move and what is asked', () => {
    show(
      <>
        <p {...markAsked}>Vii robot laadijani.</p>
        <span {...markFirst(true)} />
        <span {...markFirst(true, 'to')} />
      </>,
    );
    const lit = hand()!.querySelector('mask')!;
    expect(lit.querySelectorAll('rect[fill="black"]')).toHaveLength(1);
    expect(lit.querySelectorAll('circle')).toHaveLength(1);
  });

  it('shows none where the game marks nothing, or while it waits', () => {
    show(<span {...markFirst(false)} />);
    expect(hand()).toBeNull();
    cleanup();
    show(<span {...markFirst(true)} />, true);
    expect(hand()).toBeNull();
  });
});

describe('Nudge', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('is there only while something is marked', () => {
    const at = (is: boolean) => (
      <>
        <span {...markNudge(is)} />
        <Nudge />
      </>
    );
    const { rerender } = render(at(false));
    expect(screen.queryByTestId('nudge')).toBeNull();
    rerender(at(true));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(screen.getByTestId('nudge').firstChild).toHaveClass('first-move-taps');
  });

  it('pulls where the move goes to another place', () => {
    const middle = (y: number) => (one: HTMLElement | null) => {
      if (one) one.getBoundingClientRect = () => new DOMRect(100, y, 0, 0);
    };
    render(
      <>
        <span {...markNudge(true)} ref={middle(200)} />
        <span {...markNudge(true, 'to')} ref={middle(290)} />
        <Nudge />
      </>,
    );
    act(() => {
      vi.advanceTimersByTime(300);
    });
    const nudge = screen.getByTestId('nudge').firstChild as HTMLElement;
    expect(nudge).toHaveClass('first-move-goes');
    expect(nudge.style.getPropertyValue('--dy')).toBe('90px');
  });
});

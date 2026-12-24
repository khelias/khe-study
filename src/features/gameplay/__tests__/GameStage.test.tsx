import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { markFirst, markNudge } from '../../../components/markFirst';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import { GameStage } from '../GameStage';
import '../../../games/registrations';

describe('GameStage', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePlaySessionStore.getState().resetSessionState();
    usePlaySessionStore.getState().startGame('word_builder');
    usePlaySessionStore.setState({ firstMove: false });
  });
  afterEach(() => vi.useRealTimers());

  const wait = (ms: number) => {
    for (let past = 0; past < ms; past += 100) act(() => void vi.advanceTimersByTime(100));
  };
  const show = (paused = false) =>
    render(
      <GameStage paused={paused} className="">
        <button {...markFirst(true)} {...markNudge(true)} />
      </GameStage>,
    );
  const hand = () => screen.queryByTestId('nudge');
  const calls = () => document.querySelector('[data-lamp-calls]');

  it('shows a step to a child who has stopped, and then has the lamp call', () => {
    show();
    wait(4900);
    expect(hand()).toBeNull();
    wait(500);
    expect(hand()).not.toBeNull();
    expect(calls()).toBeNull();
    wait(7000);
    expect(calls()).not.toBeNull();
  });

  it('has the lamp call at once after two misses', () => {
    show();
    act(() => {
      usePlaySessionStore.getState().noteMiss();
      usePlaySessionStore.getState().noteMiss();
    });
    wait(1600);
    expect(calls()).not.toBeNull();
    expect(hand()).toBeNull();
  });

  it('leaves the child be under a sheet, at the first move and after the round', () => {
    const { unmount } = show(true);
    wait(15_000);
    expect(hand() ?? calls()).toBeNull();
    unmount();

    usePlaySessionStore.setState({ firstMove: true });
    const first = show();
    wait(15_000);
    expect(screen.getByTestId('first-move')).toBeInTheDocument();
    expect(hand() ?? calls()).toBeNull();
    first.unmount();

    usePlaySessionStore.setState({ firstMove: false });
    act(() => {
      for (let i = 0; i < 3; i++) usePlaySessionStore.getState().loseRoundLife();
    });
    show();
    wait(15_000);
    expect(hand() ?? calls()).toBeNull();
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { PaidHintButtons } from '../PaidHintButtons';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import '../../../games/registrations';

const HINTS = [
  { id: 'eliminate', cost: 1, labelKey: 'games.battlelearn.hintEliminateCost' },
  { id: 'reveal', cost: 3, labelKey: 'games.battlelearn.hintRevealCost' },
];

describe('PaidHintButtons', () => {
  afterEach(cleanup);
  const onHint = vi.fn();
  const lamp = () => screen.getByTestId('hint-lamp');
  const show = (stars: number, isOff?: (id: string) => boolean) => {
    onHint.mockReset();
    render(<PaidHintButtons hints={HINTS} stars={stars} onHintClick={onHint} isOff={isOff} />);
    fireEvent.click(lamp());
  };
  const offer = () => screen.queryByRole('dialog');
  const waits = () => usePlaySessionStore.getState().hintOpen;

  it('is one lamp for every hint, which says what each does and costs before a star goes', () => {
    show(5);
    const [first, second] = within(offer()!).getAllByRole('button');
    expect(first).toHaveTextContent('Võta üks vale vastus ära1');
    expect(second).toHaveTextContent('3');
    expect(waits()).toBe(true);
    expect(onHint).not.toHaveBeenCalled();

    onHint.mockImplementation(() => expect(waits()).toBe(false));
    fireEvent.click(first!);
    expect(onHint.mock.calls).toEqual([['eliminate']]);
    expect(offer()).toBeNull();
  });

  it('gives the first of a round for nothing, and calls only with one the child can take', () => {
    usePlaySessionStore.getState().startGame('battlelearn');
    show(0);
    expect(screen.getByTestId('hint-take-reveal')).toBeEnabled();
    expect(offer()).not.toHaveTextContent('1');
    expect(lamp()).toHaveClass('lamp');
    cleanup();
    usePlaySessionStore.getState().payForHint(1);
    show(0);
    expect(screen.getByTestId('hint-take-eliminate')).toBeDisabled();
    expect(lamp()).not.toHaveClass('lamp');
    usePlaySessionStore.getState().resetSessionState();
  });

  it('sells none that costs more than the child has', () => {
    show(2);
    expect(screen.getByTestId('hint-take-eliminate')).toBeEnabled();
    expect(screen.getByTestId('hint-take-reveal')).toBeDisabled();
  });

  it('shows only the hints that help now, and is off when none does', () => {
    show(5, (id) => id === 'reveal');
    expect(within(offer()!).getAllByRole('button')).toHaveLength(1);
    cleanup();
    show(5, () => true);
    expect(lamp()).toBeDisabled();
    expect(offer()).toBeNull();
  });

  it('closes by a tap beside it and by Escape, for no star', () => {
    show(5);
    fireEvent.click(offer()!);
    expect(offer()).not.toBeNull();
    fireEvent.click(offer()!.closest('.fixed')!);
    expect(offer()).toBeNull();
    fireEvent.click(lamp());
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(offer()).toBeNull();
    expect(waits()).toBe(false);
    expect(onHint).not.toHaveBeenCalled();
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PaidHintButtons } from '../PaidHintButtons';
import { usePlaySessionStore } from '../../../stores/playSessionStore';

const HINT = { id: 'eliminate', cost: 1, labelKey: 'games.battlelearn.hintEliminateCost' };

describe('PaidHintButtons', () => {
  afterEach(cleanup);
  const onHint = vi.fn();
  const show = (stars: number) => {
    onHint.mockReset();
    render(<PaidHintButtons hints={[HINT]} stars={stars} onHintClick={onHint} />);
    fireEvent.click(screen.getByTestId('paid-hint-eliminate'));
  };
  const offer = () => screen.queryByRole('dialog');
  const waits = () => usePlaySessionStore.getState().hintOpen;

  it('says what the hint does and how many stars there are, and takes the star after that', () => {
    show(5);
    expect(offer()).toHaveAccessibleName('Eemalda üks vale vastus');
    expect(offer()).toHaveTextContent('Sul on 5');
    expect(waits()).toBe(true);
    expect(onHint).not.toHaveBeenCalled();

    onHint.mockImplementation(() => expect(waits()).toBe(false));
    fireEvent.click(screen.getByTestId('hint-take'));
    expect(onHint.mock.calls).toEqual([['eliminate']]);
    expect(offer()).toBeNull();
  });

  it('says where stars come from to a child without enough', () => {
    show(0);
    expect(offer()).toHaveTextContent('Tähti saad, kui ring on tehtud.');
    expect(screen.queryByTestId('hint-take')).toBeNull();
  });

  it('closes by a tap beside it and by Escape, for no star', () => {
    show(5);
    fireEvent.click(offer()!);
    expect(offer()).not.toBeNull();
    fireEvent.click(offer()!.closest('.fixed')!);
    expect(offer()).toBeNull();
    fireEvent.click(screen.getByTestId('paid-hint-eliminate'));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(offer()).toBeNull();
    expect(waits()).toBe(false);
    expect(onHint).not.toHaveBeenCalled();
  });
});

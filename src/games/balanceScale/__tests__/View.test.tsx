import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BalanceScaleView } from '../View';
import type { BalanceScaleProblem } from '../../../types/game';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));
vi.mock('../../../components/world/pictures', async (original) => ({
  ...(await original<typeof import('../../../components/world/pictures')>()),
  useWorldPictures: () => true,
}));

const task = (over: Partial<BalanceScaleProblem> = {}): BalanceScaleProblem => ({
  type: 'balance_scale',
  display: { left: [4, 3], right: [2], hidden: { side: 'right', count: 1 } },
  answer: 5,
  weights: [1, 2, 5],
  uid: 'one',
  ...over,
});

const lay = (weight: number) =>
  fireEvent.click(screen.getByRole('button', { name: `Pane kausile ${weight}` }));
const laid = () => screen.queryAllByRole('button', { name: /^Võta maha/ });
const letGo = () => screen.getByTestId('let-go');
const settle = () =>
  act(() => {
    vi.advanceTimersByTime(1500);
  });

describe('BalanceScaleView', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const show = (problem = task(), props = {}) => {
    const onAnswer = vi.fn();
    const view = render(
      <BalanceScaleView problem={problem} onAnswer={onAnswer} soundEnabled={false} {...props} />,
    );
    return { onAnswer, ...view };
  };

  it('answers with a sum of several weights, once however often the button is tapped', () => {
    const { onAnswer } = show();
    expect(letGo()).toHaveProperty('disabled', true);
    lay(2);
    lay(2);
    lay(1);
    fireEvent.click(letGo());
    fireEvent.click(letGo());
    settle();
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false }]]);
    expect(screen.getByRole('status').textContent).toBe('Tasakaalus!');
  });

  it('says when the load is too light', () => {
    show();
    lay(2);
    fireEvent.click(letGo());
    settle();
    expect(screen.getByRole('status').textContent).toBe('Liiga kerge');
  });

  it('leaves a plain block under the number of a weight whose picture fails', () => {
    show();
    const weight = screen.getByRole('button', { name: 'Pane kausile 2' });
    fireEvent.error(weight.querySelector('img')!);
    expect(weight.querySelector('[data-stand-in]')).toBeTruthy();
    expect(weight.textContent).toBe('2');
    fireEvent.click(weight);
    expect(laid()).toHaveLength(1);
  });

  it('keeps a wrong load to be mended, and lets go again only after a change', () => {
    const { onAnswer } = show();
    lay(5);
    lay(1);
    fireEvent.click(letGo());
    expect(laid()[0]).toHaveProperty('disabled', true);
    settle();
    expect(onAnswer.mock.calls).toEqual([[false]]);
    expect(screen.getByRole('status').textContent).toBe('Liiga raske');
    expect(laid()).toHaveLength(2);
    fireEvent.click(letGo());
    settle();
    expect(onAnswer).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Võta maha 1' }));
    fireEvent.click(letGo());
    settle();
    expect(onAnswer.mock.calls).toEqual([[false], [true, { revealed: true }]]);
  });

  it('lays each weight as a pair at two equal unknowns', () => {
    const { onAnswer } = show(
      task({
        display: { left: [], right: [5, 4, 7], hidden: { side: 'left', count: 2 } },
        answer: 8,
        weights: [1, 2, 5, 10],
      }),
    );
    lay(5);
    expect(laid()).toHaveLength(2);
    lay(2);
    lay(1);
    expect(screen.getByRole('button', { name: 'Pane kausile 1' })).toHaveProperty('disabled', true);
    fireEvent.click(letGo());
    settle();
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false }]]);
  });

  it('starts the next task with an empty pan', () => {
    const { rerender } = show();
    lay(5);
    rerender(
      <BalanceScaleView
        problem={task({ uid: 'two', answer: 3 })}
        onAnswer={vi.fn()}
        soundEnabled={false}
      />,
    );
    expect(laid()).toHaveLength(0);
    expect(letGo()).toHaveProperty('disabled', true);
  });

  it("shows the full pan's sum for a star, and once", () => {
    const spendStars = vi.fn(() => true);
    show(task(), { stars: 3, spendStars });
    fireEvent.click(screen.getByTestId('paid-hint-show_sum'));
    expect(screen.getByText('Kokku 7')).toBeTruthy();
    expect(spendStars).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('paid-hint-show_sum')).toBeNull();
  });

  it('sells no hint once the scale is let go', () => {
    const spendStars = vi.fn(() => true);
    show(task(), { stars: 3, spendStars });
    lay(5);
    fireEvent.click(letGo());
    fireEvent.click(screen.getByTestId('paid-hint-show_sum'));
    expect(spendStars).not.toHaveBeenCalled();
  });
});

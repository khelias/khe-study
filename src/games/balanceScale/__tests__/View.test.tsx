import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { BalanceScaleView } from '../View';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import { createRound } from '../../../engine/round';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import type { BalanceScaleProblem } from '../../../types/game';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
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
const settle = () =>
  act(() => {
    vi.advanceTimersByTime(1500);
  });

describe('BalanceScaleView', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePlaySessionStore.getState().resetSessionState();
  });
  afterEach(() => vi.useRealTimers());

  const show = (problem = task(), props = {}) => {
    const onAnswer = vi.fn();
    const view = render(
      <BalanceScaleView problem={problem} onAnswer={onAnswer} soundEnabled={false} {...props} />,
    );
    return { onAnswer, ...view };
  };

  it('answers with a sum of several weights as soon as the scale is level', () => {
    const { onAnswer } = show();
    lay(2);
    lay(2);
    settle();
    expect(onAnswer).not.toHaveBeenCalled();
    lay(1);
    expect(laid()[0]).toBeDisabled();
    settle();
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false }]]);
    expect(screen.getByRole('status').textContent).toBe('Tasakaalus!');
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

  it('costs one life for too much, until some of it is taken off', () => {
    const { onAnswer } = show();
    lay(5 - 3);
    lay(5);
    expect(screen.getByRole('status').textContent).toBe('Liiga raske! Võta üks maha.');
    settle();
    settle();
    expect(onAnswer.mock.calls).toEqual([[false]]);
    // Nothing more goes on a scale that is too heavy.
    expect(screen.getByRole('button', { name: 'Pane kausile 1' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Võta maha 2' }));
    settle();
    expect(onAnswer.mock.calls).toEqual([[false], [true, { revealed: true }]]);
  });

  it('costs nothing when a weight too many is taken off at once', () => {
    const { onAnswer } = show();
    lay(5 - 3);
    lay(5);
    fireEvent.click(screen.getByRole('button', { name: 'Võta maha 5' }));
    settle();
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('marks the last weight for the hand while the scale is too heavy', () => {
    show();
    lay(2);
    expect(document.querySelector('[data-nudge]')).toBeNull();
    lay(5);
    settle();
    settle();
    expect(document.querySelector('[data-nudge]')).toHaveAccessibleName('Võta maha 5');
  });

  it('costs its life also when what is taken off at once does not help', () => {
    const { onAnswer } = show();
    lay(1);
    lay(2);
    lay(5);
    fireEvent.click(screen.getByRole('button', { name: 'Võta maha 1' }));
    settle();
    expect(onAnswer.mock.calls).toEqual([[false]]);
    // Judged once, it costs no second one on the way down.
    fireEvent.click(screen.getByRole('button', { name: 'Võta maha 2' }));
    settle();
    expect(onAnswer.mock.calls).toEqual([[false], [true, { revealed: true }]]);
  });

  it('comes back without the weight that was being judged when it was left', () => {
    usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 8 }) });
    const { unmount } = show();
    lay(2);
    lay(5);
    unmount();
    const { onAnswer } = show();
    expect(laid()).toHaveLength(1);
    settle();
    expect(onAnswer).not.toHaveBeenCalled();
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
  });

  it("shows the full pan's sum for a star, and once", () => {
    const spendStars = vi.fn(() => true);
    show(task(), { stars: 3, spendStars });
    takeHint('show_sum');
    expect(screen.getByText('Kokku 7')).toBeTruthy();
    expect(spendStars).toHaveBeenCalledTimes(1);
    expect(hintsOffered()).toEqual([]);
  });

  it('sells no hint once the scale is level', () => {
    const spendStars = vi.fn(() => true);
    show(task(), { stars: 3, spendStars });
    lay(5);
    expect(hintsOffered()).toEqual([]);
    expect(spendStars).not.toHaveBeenCalled();
  });
});

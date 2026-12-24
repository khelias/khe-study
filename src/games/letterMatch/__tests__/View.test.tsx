import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { LANDING_MS, WRONG_MS } from '../../../components/oak/useLaying';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import { LetterMatchView } from '../View';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

describe('LetterMatchView', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());
  const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

  it('closes a wrong letter and leaves the child to find the right one', () => {
    const onAnswer = vi.fn();
    render(
      <LetterMatchView
        problem={{
          type: 'letter_match',
          display: 'G',
          parts: ['g'],
          given: [],
          options: ['d', 'g', 'b'],
          uid: 'g',
        }}
        onAnswer={onAnswer}
        soundEnabled={false}
      />,
    );
    expect(screen.getByTestId('letter-match-prompt')).toHaveTextContent('G');
    const [d, g] = [
      screen.getByTestId('standard-answer-0'),
      screen.getByTestId('standard-answer-1'),
    ];

    fireEvent.click(d);
    wait(LANDING_MS);
    expect(onAnswer.mock.calls).toEqual([[false]]);
    expect(d).toHaveAttribute('data-mark', 'wrong');
    wait(WRONG_MS);
    expect(d).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(d);
    wait(LANDING_MS);
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(d).toHaveAttribute('data-mark', 'wrong');
    expect(g).not.toHaveAttribute('data-mark');

    fireEvent.click(g);
    wait(LANDING_MS);
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true });
    // One colour: a red vowel on the stump would name its pair.
    expect(document.querySelector('.oak-vowel, .oak-consonant')).toBeNull();
  });

  it('takes a wrong letter away for a hint', () => {
    const spendStars = vi.fn(() => true);
    render(
      <LetterMatchView
        problem={{
          type: 'letter_match',
          display: 'G',
          parts: ['g'],
          given: [],
          options: ['d', 'g', 'b'],
          uid: 'g',
        }}
        onAnswer={vi.fn()}
        soundEnabled={false}
        stars={2}
        spendStars={spendStars}
      />,
    );
    takeHint('eliminate');
    expect(spendStars).toHaveBeenCalledWith(1);
    expect(screen.getAllByTestId(/^standard-answer-/)).toHaveLength(2);
    expect(screen.getByTestId('standard-answer-1')).toBeInTheDocument();

    // One the child has tried is out already, and no hint goes for it.
    fireEvent.click(screen.getAllByTestId(/^standard-answer-[02]$/)[0]!);
    wait(LANDING_MS + WRONG_MS);
    expect(hintsOffered()).toEqual([]);
  });
});

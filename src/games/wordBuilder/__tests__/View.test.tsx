import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { LANDING_MS, WRONG_MS } from '../../../components/oak/useLaying';
import { createRound } from '../../../engine/round';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import type { WordBuilderProblem } from '../../../types/game';
import { WordGameView } from '../View';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

const word = (over: Partial<WordBuilderProblem> = {}): WordBuilderProblem => ({
  type: 'word_builder',
  target: 'CAT',
  emoji: '🐱',
  shuffled: Array.from('TACX', (char) => ({ char, id: char })),
  uid: 'cat',
  ...over,
});

const show = (problem = word(), stars = 5) => {
  const onAnswer = vi.fn();
  const spendStars = vi.fn(() => true);
  const view = (one: WordBuilderProblem) => (
    <StrictMode>
      <WordGameView
        problem={one}
        onAnswer={onAnswer}
        soundEnabled={false}
        stars={stars}
        spendStars={spendStars}
      />
    </StrictMode>
  );
  const { rerender } = render(view(problem));
  return { onAnswer, spendStars, next: (one: WordBuilderProblem) => rerender(view(one)) };
};
const log = () => screen.getByTestId('oak-log');
const block = (letter: string) =>
  within(log()).getByRole('button', { name: new RegExp(`^Klots ${letter}(,|$)`) });
const lay = (letters: string) => {
  for (const letter of letters) fireEvent.click(block(letter));
};
const read = () =>
  within(log())
    .getAllByRole('button')
    .filter((one) => one.dataset.laid !== undefined)
    .sort((a, b) => Number(a.dataset.laid) - Number(b.dataset.laid))
    .map((one) => one.textContent)
    .join('');
const drag = (letter: string, dx: number, dy: number) => {
  const one = block(letter);
  fireEvent.pointerDown(one, { button: 0, clientX: 100, clientY: 100 });
  fireEvent.pointerMove(one, { clientX: 100 + dx / 2, clientY: 100 + dy / 2 });
  fireEvent.pointerMove(one, { clientX: 100 + dx, clientY: 100 + dy });
  fireEvent.pointerUp(one, { clientX: 100 + dx, clientY: 100 + dy });
  fireEvent.click(one);
};
/** Where a block stands, from its style. */
const at = (letter: string) => {
  const [, x = 0, y = 0] = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(
    block(letter).style.transform,
  )!;
  return { x: Number(x), y: Number(y) };
};

const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

describe('WordGameView', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    usePlaySessionStore.setState({ round: createRound({ kind: 'tasks', size: 6 }), kept: {} });
  });
  afterEach(() => {
    vi.useRealTimers();
    usePlaySessionStore.setState({ round: null });
  });

  it('shows the picture and every letter as a named button', () => {
    show();
    expect(screen.getByTestId('word-builder-emoji')).toHaveTextContent('🐱');
    expect(within(log()).getAllByRole('button')).toHaveLength(4);
    lay('T');
    expect(block('T')).toHaveAccessibleName('Klots T, palgil kohal 1');
    lay('T');
    expect(read()).toBe('');
  });

  it('answers a right word once, when its last letter has landed', () => {
    const { onAnswer } = show();
    lay('CAT');
    expect(onAnswer).not.toHaveBeenCalled();
    wait(LANDING_MS);
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false }]]);
    expect(screen.getByRole('status')).toHaveTextContent('Õige: CAT');
    expect(block('C')).toHaveAttribute('data-mark', 'right');
    expect(block('X')).not.toHaveAttribute('data-mark');
    lay('C');
    wait(5000);
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(read()).toBe('CAT');
  });

  it('keeps the right letters of a wrong word, and the word found then is no first try', () => {
    const { onAnswer } = show();
    lay('CXT');
    wait(LANDING_MS);
    expect(onAnswer.mock.calls).toEqual([[false]]);
    expect(block('X')).toHaveAttribute('data-mark', 'wrong');
    expect(block('C')).toHaveAttribute('data-mark', 'right');
    expect(screen.getByRole('status')).toHaveTextContent('Vales kohas: X');
    // Nothing moves until the wrong one is back.
    lay('C');
    expect(read()).toBe('CXT');
    wait(WRONG_MS);
    expect(read()).toBe('CT');
    lay('C');
    expect(read()).toBe('CT');
    lay('A');
    wait(LANDING_MS);
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true });
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });

  it('lays the word right when a wrong one has lost the round', () => {
    const { onAnswer } = show();
    onAnswer.mockImplementation(() =>
      usePlaySessionStore.setState((state) => ({ round: { ...state.round!, status: 'lost' } })),
    );
    lay('CXT');
    wait(LANDING_MS);
    expect(read()).toBe('CXT');
    wait(WRONG_MS);
    expect(read()).toBe('CAT');
    expect(screen.getByRole('status')).toHaveTextContent('Õige: CAT');
    expect(block('A')).toHaveAttribute('data-mark', 'right');
    lay('A');
    wait(5000);
    expect(read()).toBe('CAT');
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('starts clean on the next word, also from the middle of a wrong one', () => {
    const { onAnswer, next } = show();
    lay('CXT');
    wait(LANDING_MS);
    next(
      word({ uid: 'dog', target: 'DOG', shuffled: [...'GOD'].map((char) => ({ char, id: char })) }),
    );
    wait(WRONG_MS);
    expect(within(log()).getAllByRole('button')).toHaveLength(3);
    lay('DOG');
    wait(LANDING_MS);
    expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: false });
  });

  it('gives the first letters of a long word, which cannot be taken off', () => {
    show(word({ preFilledPositions: [0] }));
    expect(read()).toBe('C');
    lay('C');
    expect(read()).toBe('C');
    expect(screen.getByTestId('oak-block-0')).toHaveTextContent('T');
  });

  describe('dragging', () => {
    it('puts a letter where it is let go, and off the log when that is the grass', () => {
      show();
      lay('CA');
      const [c, a, t] = [at('C'), at('A'), at('T')];
      const third = { x: a.x + (a.x - c.x), y: a.y };
      drag('T', third.x - t.x + 5, third.y - t.y - 8);
      expect(block('T')).toHaveAttribute('data-laid', '2');
      expect(at('T')).toEqual(third);
      wait(LANDING_MS);
    });

    it('swaps two letters on the log, and takes one off when it is let go outside', () => {
      show();
      lay('AC');
      const [a, c] = [at('A'), at('C')];
      drag('C', a.x - c.x, 0);
      expect(read()).toBe('CA');
      drag('A', 0, 200);
      expect(read()).toBe('C');
    });

    it('takes a finger that hardly moved for a tap', () => {
      show();
      drag('C', 3, 2);
      expect(read()).toBe('C');
    });

    it('takes a small slide for a tap, onto the log and off it', () => {
      show();
      drag('C', 9, 6);
      expect(read()).toBe('C');
      drag('C', -9, 6);
      expect(read()).toBe('');
    });

    it('stays in the hand that took it while another finger touches', () => {
      show();
      lay('C');
      const [c, a] = [at('C'), at('A')];
      const point = (kind: 'Down' | 'Move' | 'Up', letter: string, id: number, x = 0, y = 0) =>
        fireEvent[`pointer${kind}`](block(letter), {
          button: 0,
          pointerId: id,
          clientX: x,
          clientY: y,
        });
      point('Down', 'A', 1);
      point('Move', 'A', 1, 0, -50);
      for (const letter of ['A', 'X']) {
        point('Down', letter, 2);
        point('Up', letter, 2);
      }
      expect(at('A')).toEqual({ x: a.x, y: a.y - 50 });
      point('Up', 'A', 1, c.x - a.x, c.y - a.y);
      expect(read()).toBe('A');
      expect(at('A')).toEqual(c);
    });
  });

  describe('hints', () => {
    const buy = takeHint;

    it('lays the next letter, out of a wrong place too', () => {
      const { spendStars } = show();
      lay('TC');
      buy('reveal_next');
      expect(spendStars).toHaveBeenCalledWith(1);
      expect(read()).toBe('C');
    });

    it('costs no heart when it fills a log that is wrong elsewhere', () => {
      const { onAnswer } = show();
      // T and A lie on each other's places, with the first one free.
      lay('XT');
      const [first, second] = [at('X'), at('T')];
      lay('X');
      drag('A', 2 * second.x - first.x - at('A').x, second.y - at('A').y);
      expect(['T', 'A'].map((one) => block(one).dataset.laid)).toEqual(['1', '2']);
      buy('reveal_next');
      expect(read()).toBe('CTA');
      wait(LANDING_MS);
      expect(onAnswer).not.toHaveBeenCalled();
      expect(read()).toBe('C');
    });

    it('ends a word as an answer', () => {
      const { onAnswer } = show();
      for (let i = 0; i < 3; i++) buy('reveal_next');
      wait(LANDING_MS);
      expect(onAnswer.mock.calls).toEqual([[true, { revealed: false }]]);
    });

    it('takes a letter away once, and then is off', () => {
      show();
      buy('eliminate');
      expect(within(log()).queryByRole('button', { name: 'Klots X' })).toBeNull();
      expect(hintsOffered()).toEqual(['reveal_next']);
    });

    it('takes no star while the needless letter lies on the log', () => {
      show();
      lay('X');
      expect(hintsOffered()).toEqual(['reveal_next']);
      lay('X');
      expect(hintsOffered()).toContain('eliminate');
    });

    it('does not offer to take a letter away when every one is needed', () => {
      show(word({ shuffled: Array.from('TAC', (char) => ({ char, id: char })) }));
      expect(hintsOffered()).toEqual(['reveal_next']);
    });
  });

  it('moves the squirrel by the round, up to its nest', () => {
    show();
    const squirrel = screen.getByTestId('oak-squirrel');
    expect(squirrel).toHaveAttribute('data-step', '0');
    act(() =>
      usePlaySessionStore.setState((state) => ({ round: { ...state.round!, progress: 6 } })),
    );
    expect(screen.getByTestId('oak-squirrel')).toBe(squirrel);
    expect(squirrel).toHaveAttribute('data-step', '6');
  });
});

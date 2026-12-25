import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { CompareSizesView } from '../View';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import { usePlaySessionStore } from '../../../stores/playSessionStore';
import type { NutPair } from '../../../engine/magpieRace';
import type { CompareSizesProblem } from '../../../types/game';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

const pair = (left: number, right: number, over: Partial<NutPair> = {}): NutPair => ({
  left,
  right,
  faces: [null, null],
  long: 1,
  ...over,
});
const heaps = (...pairs: NutPair[]): CompareSizesProblem => ({
  type: 'compare_sizes',
  uid: 'race',
  pairs,
  canBeEqual: true,
});

const onAnswer = vi.fn();
const spendStars = vi.fn(() => true);
const show = (problem: CompareSizesProblem) => {
  const view = (more = {}) => (
    <CompareSizesView
      problem={problem}
      onAnswer={onAnswer}
      soundEnabled
      stars={9}
      spendStars={spendStars}
      {...more}
    />
  );
  const { rerender } = render(view());
  return (more: object) => rerender(view(more));
};
const wait = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};
const heap = (side: 'left' | 'right') => screen.getByTestId(`race-${side}`);
const said = () => screen.getByRole('status').textContent;
const score = () => screen.getByTestId('race-score').textContent;
/** The first pair is uncovered after a longer look at what to do. */
const UNCOVERED_MS = 1900;
/** The nuts are carried off, and the next heaps uncovered. */
const NEXT_MS = 2600;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  usePlaySessionStore.getState().resetSessionState();
});
afterEach(() => vi.useRealTimers());

describe('CompareSizesView', () => {
  it('covers the heaps first, then says what lies on each stump', () => {
    show(heaps(pair(1, 5), pair(4, 2)));
    expect(heap('left')).toBeDisabled();
    expect(heap('left')).toHaveAccessibleName('Vasak hunnik');
    wait(UNCOVERED_MS);
    expect(heap('left')).toBeEnabled();
    expect(heap('left')).toHaveAccessibleName('Vasak hunnik: 1 pähkel');
    expect(heap('right')).toHaveAccessibleName('Parem hunnik: 5 pähklit');
    expect(said()).toBe('Vasak hunnik: 1 pähkel. Parem hunnik: 5 pähklit');
  });

  it('does not turn the magpie to the bigger heap before it sets off there', () => {
    show(heaps(pair(5, 1)));
    const magpie = () => screen.getByTestId('race-bird').style.transform;
    expect(magpie()).toContain('translate');
    expect(magpie()).not.toContain('scaleX');
    wait(UNCOVERED_MS + 2500);
    expect(magpie()).not.toContain('scaleX');
    wait(2000);
    expect(magpie()).toContain('scaleX(-1)');
  });

  it('gives the child the bigger heap and the magpie the other, once', () => {
    show(heaps(pair(1, 5), pair(4, 2)));
    wait(UNCOVERED_MS);
    fireEvent.click(heap('right'));
    fireEvent.click(heap('right'));
    expect(onAnswer.mock.calls).toEqual([[true, { item: '1 | 5' }]]);
    expect(said()).toBe('1 < 5');
    expect(score()).toContain('Sinu pähklid: 5');
    expect(score()).toContain('Haraka pähklid: 1');
    wait(NEXT_MS);
    expect(heap('left')).toHaveAccessibleName('Vasak hunnik: 4 pähklit');
  });

  it('answers a wrong grab, and two equal heaps called so are both the child’s', () => {
    show(heaps(pair(1, 5), pair(3, 3)));
    wait(UNCOVERED_MS);
    fireEvent.click(heap('left'));
    expect(onAnswer.mock.calls).toEqual([[false, { item: '1 | 5' }]]);
    expect(said()).toBe('1 < 5. Suurema viis harakas.');
    wait(NEXT_MS);
    const equal = screen.getByRole('button', { name: 'Võrdsed' });
    expect(equal.querySelectorAll('img')).toHaveLength(4);
    fireEvent.click(equal);
    expect(onAnswer).toHaveBeenLastCalledWith(true, { item: '3 | 3' });
    expect(said()).toBe('3 = 3. Said mõlemad endale!');
    expect(score()).toContain('Sinu pähklid: 7');
  });

  it('starts each pair with nothing gone wrong on it', () => {
    show(heaps(pair(1, 5), pair(3, 1)));
    wait(UNCOVERED_MS);
    act(() => usePlaySessionStore.getState().noteMiss());
    fireEvent.click(heap('left'));
    wait(NEXT_MS);
    expect(usePlaySessionStore.getState().misses).toBe(0);
  });

  it('has no word for equal where no two heaps are', () => {
    show({ ...heaps(pair(1, 5)), canBeEqual: false });
    wait(UNCOVERED_MS);
    expect(screen.queryByRole('button', { name: 'Võrdsed' })).toBeNull();
    fireEvent.keyDown(window, { key: 'ArrowDown' });
    expect(onAnswer).not.toHaveBeenCalled();
  });

  it('takes the arrow keys', () => {
    show(heaps(pair(1, 5)));
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onAnswer).not.toHaveBeenCalled();
    wait(UNCOVERED_MS);
    fireEvent.keyDown(window, { key: 'ArrowRight', repeat: true });
    fireEvent.keyDown(window, { key: 'ArrowRight', altKey: true });
    expect(onAnswer).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(onAnswer.mock.calls).toEqual([[true, { item: '1 | 5' }]]);
  });

  it('lets the magpie have a late pair for no life, and waits after two of them', () => {
    show(heaps(pair(1, 5), pair(4, 2), pair(2, 6)));
    wait(UNCOVERED_MS + 5200);
    expect(said()).toBe('1 < 5. Harakas jõudis ette!');
    expect(score()).toContain('Haraka pähklid: 5');
    // The magpie takes its time after it.
    wait(NEXT_MS + 5200);
    expect(heap('left')).toBeEnabled();
    wait(2000);
    expect(said()).toBe('4 > 2. Harakas jõudis ette!');
    wait(60_000);
    expect(onAnswer).not.toHaveBeenCalled();
    expect(said()).toMatch(/puhkab/);
    expect(screen.getByRole('button', { name: 'Edasi' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Edasi' }));
    wait(1000);
    expect(heap('right')).toHaveAccessibleName('Parem hunnik: 6 pähklit');
  });

  it('holds still under a sheet, and by a hint while the child counts', () => {
    const change = show(heaps(pair(1, 5)));
    wait(UNCOVERED_MS);
    change({ paused: true });
    wait(20_000);
    fireEvent.click(heap('right'));
    expect(onAnswer).not.toHaveBeenCalled();
    change({ paused: false });
    takeHint('hold_magpie');
    expect(spendStars).toHaveBeenCalledWith(1);
    expect(hintsOffered()).toEqual([]);
    wait(20_000);
    expect(heap('right')).toBeEnabled();
    fireEvent.click(heap('right'));
    expect(onAnswer.mock.calls).toEqual([[true, { item: '1 | 5' }]]);
  });

  it('shows numbers and sums, and the sum’s heap is no bigger to look at', () => {
    show(heaps(pair(12, 11, { faces: ['10 + 2', '11'] })));
    wait(UNCOVERED_MS);
    expect(heap('left')).toHaveAccessibleName('Vasak hunnik: 10 + 2');
    fireEvent.click(heap('left'));
    expect(said()).toBe('10 + 2 > 11');
  });

  it('stays as it is once the round is lost', () => {
    show(heaps(pair(1, 5), pair(4, 2)));
    wait(UNCOVERED_MS);
    fireEvent.click(heap('left'));
    usePlaySessionStore.setState({ round: { status: 'lost' } as never });
    const lost = said();
    wait(8000);
    expect(said()).toBe(lost);
    expect(screen.queryByTestId('race-child')).toBeNull();
  });

  it('counts both hoards after the eighth right grab', () => {
    show(heaps(pair(1, 5), pair(2, 6)));
    wait(UNCOVERED_MS);
    for (let i = 0; i < 8; i++) {
      fireEvent.click(heap('right'));
      if (i < 7) wait(NEXT_MS);
    }
    expect(onAnswer).toHaveBeenCalledTimes(8);
    wait(3800);
    expect(screen.getByTestId('race-child')).toHaveTextContent('44');
    expect(screen.getByTestId('race-magpie')).toHaveTextContent('12');
    expect(said()).toBe('Sinul 44, harakal 12');
  });
});

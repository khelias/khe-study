import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { LANDING_MS } from '../../../components/oak/useLaying';
import { hintsOffered, takeHint } from '../../../test/takeHint';
import { SyllableGameView } from '../View';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));
vi.mock('../../../components/world/pictureSet', async (original) => ({
  ...(await original<object>()),
  pictureSet: () => ({ fetch: () => [], image: () => undefined, useReady: () => true }),
}));

describe('SyllableGameView', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('takes equal syllables in either order, and colours them letter by letter', () => {
    const onAnswer = vi.fn();
    render(
      <SyllableGameView
        problem={{
          type: 'syllable_builder',
          target: 'BANANA',
          emoji: '🍌',
          syllables: ['BA', 'NA', 'NA'],
          shuffled: ['NA', 'BA', 'NA'].map((text, i) => ({ text, id: `${text}-${i}` })),
          uid: 'banana',
        }}
        onAnswer={onAnswer}
        soundEnabled={false}
      />,
    );
    const blocks = [0, 1, 2].map((i) => screen.getByTestId(`oak-block-${i}`));
    expect(blocks[1]?.querySelector('.oak-consonant')).toHaveTextContent('B');
    expect(blocks[1]?.querySelector('.oak-vowel')).toHaveTextContent('A');
    for (const i of [1, 2, 0]) fireEvent.click(blocks[i]!);
    act(() => void vi.advanceTimersByTime(LANDING_MS));
    expect(onAnswer.mock.calls).toEqual([[true, { revealed: false }]]);
  });

  it('shows the next syllable for a hint, and offers to take one away only where one is too many', () => {
    const show = (more: string[]) =>
      render(
        <SyllableGameView
          problem={{
            type: 'syllable_builder',
            target: 'KALA',
            emoji: '🐟',
            syllables: ['KA', 'LA'],
            shuffled: ['LA', 'KA', ...more].map((text, i) => ({ text, id: `${text}-${i}` })),
            uid: 'kala',
          }}
          onAnswer={vi.fn()}
          soundEnabled={false}
          stars={5}
          spendStars={() => true}
        />,
      );
    show([]);
    expect(hintsOffered()).toEqual(['reveal_next']);
    cleanup();
    show(['MU']);
    expect(hintsOffered()).toEqual(['reveal_next', 'eliminate']);
    takeHint('eliminate');
    expect(screen.queryByText('MU')).toBeNull();
    takeHint('reveal_next');
    expect(hintsOffered()).toEqual(['reveal_next']);
    takeHint('reveal_next');
    expect(hintsOffered()).toEqual([]);
  });
});

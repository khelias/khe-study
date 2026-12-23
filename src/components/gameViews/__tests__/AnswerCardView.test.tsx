import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { AnswerCardView } from '../AnswerCardView';

vi.mock('../../../engine/audio', () => ({ playSound: vi.fn(), playMoment: vi.fn() }));

it('marks a wrong pick where it is and shows the right one, which goes on without an attempt', () => {
  const onAnswer = vi.fn();
  render(
    <AnswerCardView
      problem={{ type: 'sentence_logic', uid: 'one', options: ['on', 'under'] }}
      onAnswer={onAnswer}
      soundEnabled={false}
      prompt="Where?"
      isCorrect={(option) => option === 'under'}
      optionId={(option) => option}
      renderOption={(option) => option}
      gridClassName=""
      optionClassName=""
    />,
  );
  const [wrong, right] = [screen.getByText('on'), screen.getByText('under')];
  fireEvent.click(wrong);
  expect(onAnswer).toHaveBeenLastCalledWith(false);
  expect(wrong).toHaveAttribute('data-mark', 'wrong');
  expect(wrong).toBeDisabled();
  expect(right).toHaveAttribute('data-mark', 'shown');
  fireEvent.click(right);
  expect(onAnswer).toHaveBeenLastCalledWith(true, { revealed: true });
});

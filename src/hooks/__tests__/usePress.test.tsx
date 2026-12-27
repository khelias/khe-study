import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isAudioAwake } from '../../engine/audio';
import { usePress } from '../usePress';

vi.mock('../../engine/audio', () => ({ isAudioAwake: vi.fn() }));

const act = vi.fn();
const Button = () => <button type="button" {...usePress(act)} />;
const finger = { detail: 1 };
const first = { isPrimary: true };

describe('a press', () => {
  beforeEach(() => {
    act.mockClear();
    vi.mocked(isAudioAwake).mockReturnValue(true);
    render(<Button />);
  });

  it('answers as the finger comes down, and once', () => {
    fireEvent.pointerDown(screen.getByRole('button'), first);
    expect(act).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button'), finger);
    expect(act).toHaveBeenCalledTimes(1);
  });

  it('takes no notice of a second finger', () => {
    fireEvent.pointerDown(screen.getByRole('button'), { isPrimary: false });
    expect(act).not.toHaveBeenCalled();
  });

  it('waits for the click while no sound may begin yet', () => {
    vi.mocked(isAudioAwake).mockReturnValue(false);
    fireEvent.pointerDown(screen.getByRole('button'), first);
    expect(act).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button'), finger);
    expect(act).toHaveBeenCalledTimes(1);
  });

  it('answers the keyboard too, also after a finger that slid away', () => {
    fireEvent.pointerDown(screen.getByRole('button'), first);
    fireEvent.click(screen.getByRole('button'));
    expect(act).toHaveBeenCalledTimes(2);
  });
});

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AnimalName } from '../../animals/pictures';
import { HIS_PLACE } from '../pictures';
import { Resident } from '../Resident';

const show = (name: AnimalName, x: number, comes = true) => {
  const { container } = render(<Resident name={name} x={x} y={900} size={1} comes={comes} />);
  const piece = container.firstElementChild!.firstElementChild as HTMLElement;
  return { piece, picture: () => container.innerHTML };
};

describe('one who lives in a camp', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('walks in from the nearer side, facing its way, and then rests', async () => {
    const { piece, picture } = show('fox', HIS_PLACE.x - 300);
    expect(piece).toHaveClass('camp-walks-in');
    expect(piece.style.getPropertyValue('--from')).toBe('-150px');
    expect(picture()).toContain('fox-walk-right');
    fireEvent.animationEnd(piece);
    // Its next picture comes once it is decoded, and first it sits down.
    await act(async () => {});
    act(() => void vi.advanceTimersByTime(400));
    expect(picture()).not.toContain('fox-walk');
    expect(show('fox', HIS_PLACE.x + 300).picture()).toMatch(/fox-walk\./);
  });

  it('is put there when it has no steps of its own, and does not move when it was there', () => {
    expect(show('tree', HIS_PLACE.x).piece).toHaveClass('camp-moves-in');
    const { piece, picture } = show('fox', HIS_PLACE.x, false);
    expect(piece.className).not.toMatch(/camp-/);
    expect(picture()).not.toContain('fox-walk');
  });

  it('hops when it is touched, and only one with a voice opens its mouth', () => {
    const at = { x: 100, y: 900, size: 1 };
    const onTouch = vi.fn();
    const { container } = render(
      <>
        <Resident name="fox" {...at} onTouch={onTouch} label="Rebane" />
        <Resident name="badger" {...at} onTouch={onTouch} label="Mäger" />
      </>,
    );
    const frames = () =>
      [...container.querySelectorAll<HTMLElement>('[data-frame]')].map((one) => one.dataset.frame);
    for (const button of screen.getAllByRole('button')) fireEvent.click(button);
    expect(onTouch).toHaveBeenCalledTimes(2);
    expect(container.querySelectorAll('.rider-sings')).toHaveLength(2);
    act(() => void vi.advanceTimersByTime(160));
    expect(frames()).toEqual(['13', '0']);
  });

  it('calls anew when it is touched before it is done', () => {
    const { container } = render(
      <Resident name="fox" x={100} y={900} size={1} onTouch={vi.fn()} label="Rebane" />,
    );
    const mouth = () => container.querySelector<HTMLElement>('[data-frame]')!.dataset.frame;
    fireEvent.click(screen.getByRole('button'));
    act(() => void vi.advanceTimersByTime(1500));
    fireEvent.click(screen.getByRole('button'));
    act(() => void vi.advanceTimersByTime(1400));
    // The breath before its third call.
    expect(Number(mouth())).toBeGreaterThan(10);
  });

  it('is only a picture where nobody listens', () => {
    show('fox', HIS_PLACE.x, false);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

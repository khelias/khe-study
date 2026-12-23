import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { useDrag } from '../useDrag';

const onDrop = vi.fn();
const onTap = vi.fn();
const Thing = ({ movable }: { movable: boolean }) => {
  const { drag, handlers, wasDrag } = useDrag(movable, onDrop);
  return (
    <button type="button" {...handlers} onClick={() => !wasDrag() && onTap()}>
      {drag ? `${drag.dx} ${drag.dy}` : 'still'}
    </button>
  );
};
const at = (x: number, y: number) => ({ pointerId: 1, button: 0, clientX: x, clientY: y });

describe('useDrag', () => {
  it('drops a thing as far as it was dragged, and the click after that is no tap', () => {
    render(<Thing movable />);
    const thing = screen.getByRole('button');
    fireEvent.pointerDown(thing, at(0, 0));
    fireEvent.pointerMove(thing, at(5, -40));
    expect(thing.textContent).toBe('5 -40');
    fireEvent.pointerUp(thing, at(5, -40));
    fireEvent.click(thing);
    expect(onDrop).toHaveBeenCalledExactlyOnceWith(5, -40);
    expect(onTap).not.toHaveBeenCalled();
  });

  it('lets go of what is still held when its turn is over', () => {
    onDrop.mockClear();
    const { rerender } = render(<Thing movable />);
    const thing = screen.getByRole('button');
    fireEvent.pointerDown(thing, at(0, 0));
    fireEvent.pointerMove(thing, at(0, -40));
    rerender(<Thing movable={false} />);
    rerender(<Thing movable />);
    expect(thing.textContent).toBe('still');
    fireEvent.pointerMove(thing, at(0, -60));
    fireEvent.pointerUp(thing, at(0, -60));
    fireEvent.click(thing);
    expect(onDrop).not.toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
    fireEvent.click(thing);
    expect(onTap).toHaveBeenCalledOnce();
  });
});

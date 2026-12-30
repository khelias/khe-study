import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HATS } from '../../../engine/lallipall';
import { Lallipall } from '../Lallipall';
import { himBox, himUrl } from '../pictures';

const him = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-lallipall]')!;
const move = (container: HTMLElement) => him(container).dataset.lallipall;
const lands = (container: HTMLElement) =>
  fireEvent.animationEnd(container.querySelector('.him-body')!);
const face = (container: HTMLElement) =>
  container.querySelector<HTMLElement>('[data-frame]')?.dataset.frame;
/** His picture is there. */
const drawn = () => act(async () => {});

describe('Lallipall', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'Image',
      class {
        src = '';
        complete = true;
        naturalWidth = 10;
        decode = () => Promise.resolve();
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it('has a picture of eleven faces for every hat of his game', () => {
    for (const hat of HATS) {
      expect(himUrl(hat), hat).not.toBe('');
      expect(himBox(hat)[4], hat).toBe(11);
    }
  });

  it('is seen, and sets off, only once his picture is there', async () => {
    const { container } = render(<Lallipall x={0} y={0} arrives />);
    expect(him(container)).toHaveClass('him-unseen');
    await drawn();
    expect(him(container)).not.toHaveClass('him-unseen');
  });

  it('comes bouncing and then waits', async () => {
    const { container } = render(<Lallipall x={0} y={0} arrives />);
    await drawn();
    expect(move(container)).toBe('arrives');
    lands(container);
    expect(move(container)).toBe('waits');
  });

  it('jumps for joy once he has come when the round went well', async () => {
    const { container } = render(<Lallipall x={0} y={0} arrives mood="glad" />);
    await drawn();
    lands(container);
    expect(move(container)).toBe('jumps');
    lands(container);
    expect(move(container)).toBe('waits');
  });

  it('sits by with a sorry face when it did not', async () => {
    const { container } = render(<Lallipall x={0} y={0} mood="sorry" />);
    await drawn();
    expect(move(container)).toBe('sorry');
    expect(face(container)).toBe('10');
  });

  it('jumps for each new thing in the camp', async () => {
    const { container, rerender } = render(<Lallipall x={0} y={0} cheers={null} />);
    await drawn();
    expect(move(container)).toBe('waits');
    rerender(<Lallipall x={0} y={0} cheers="kettle" />);
    expect(move(container)).toBe('jumps');
  });

  it('jumps and answers when he is touched, and is no button where nobody answers', async () => {
    const onTouch = vi.fn();
    const { container, rerender } = render(
      <Lallipall x={0} y={0} onTouch={onTouch} label="Lallipall" />,
    );
    await drawn();
    fireEvent.click(screen.getByRole('button', { name: 'Lallipall' }));
    expect(onTouch).toHaveBeenCalledOnce();
    expect(move(container)).toBe('jumps');
    rerender(<Lallipall x={0} y={0} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});

import { afterEach, describe, expect, it } from 'vitest';
import { StrictMode, useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FocusTrap } from '../AccessibilityHelpers';

const Book = () => {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <button type="button" onClick={() => setOpen(1)}>
        Book
      </button>
      {open !== null && (
        <FocusTrap key={open}>
          <button type="button" onClick={() => setOpen(open + 1)}>
            Page {open}
          </button>
        </FocusTrap>
      )}
    </>
  );
};

describe('FocusTrap', () => {
  afterEach(cleanup);

  it('leaves the focus in a trap that takes the place of another', async () => {
    render(<Book />);
    const book = screen.getByRole('button', { name: 'Book' });
    book.focus();
    fireEvent.click(book);
    fireEvent.click(screen.getByRole('button', { name: 'Page 1' }));
    await Promise.resolve();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Page 2' }));
  });

  it('keeps the focus in the trap under StrictMode and gives it back on close', async () => {
    const Dialog = () => {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Open
          </button>
          {open && (
            <FocusTrap>
              <button type="button" onClick={() => setOpen(false)}>
                Close
              </button>
            </FocusTrap>
          )}
        </>
      );
    };
    render(
      <StrictMode>
        <Dialog />
      </StrictMode>,
    );
    const opener = screen.getByRole('button', { name: 'Open' });
    opener.focus();
    fireEvent.click(opener);
    await Promise.resolve();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await Promise.resolve();
    expect(document.activeElement).toBe(opener);
  });
});

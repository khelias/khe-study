import { afterEach, describe, expect, it } from 'vitest';
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { InlinePrompt } from '../InlinePrompt';

const Opener = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Add
      </button>
      {open && (
        <InlinePrompt
          variant="input"
          title="New learner"
          message="What is the name?"
          confirmLabel="Save"
          cancelLabel="Cancel"
          onConfirm={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      )}
    </>
  );
};

const tab = (shiftKey = false) => {
  const target = document.activeElement ?? document.body;
  return fireEvent.keyDown(target, { key: 'Tab', shiftKey });
};

describe('InlinePrompt', () => {
  afterEach(cleanup);

  it('names its input by the question', () => {
    render(<Opener />);
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('textbox', { name: 'What is the name?' })).toBeTruthy();
  });

  it('keeps Tab inside while Save is disabled', () => {
    render(<Opener />);
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    const save = screen.getByRole('button', { name: 'Save' });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    const cancel = screen.getByText('Cancel', { selector: 'button' });
    cancel.focus();
    // Cancel is the last control that can take the focus, so Tab wraps.
    expect(tab()).toBe(false);
    expect(document.activeElement).not.toBe(cancel);
    expect(screen.getByRole('dialog').contains(document.activeElement)).toBe(true);
  });

  it('gives the focus back to the button that opened it', async () => {
    render(<Opener />);
    const add = screen.getByRole('button', { name: 'Add' });
    add.focus();
    fireEvent.click(add);
    expect(document.activeElement).not.toBe(add);
    fireEvent.click(screen.getByText('Cancel', { selector: 'button' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await Promise.resolve();
    expect(document.activeElement).toBe(add);
  });
});

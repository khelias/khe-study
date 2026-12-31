import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { APP_KEY } from '../../../games/data';
import { setLocale } from '../../../i18n';
import { useGameStore } from '../../../stores/gameStore';
import { ParentModal } from '../ParentModal';
import { setLearnerMeta } from '../../../test/utils';

const renderModal = () =>
  render(
    <MemoryRouter>
      <ParentModal onClose={vi.fn()} />
    </MemoryRouter>,
  );

const meta = () => useGameStore.getState().activeLearnerProfile.meta;

describe('ParentModal', () => {
  beforeEach(() => {
    setLocale('et');
    setLearnerMeta({ focus: null });
  });

  it('focuses the path on a subject or one of its skills and shows what the child sees', () => {
    renderModal();
    expect(screen.getByRole('radio', { name: /Lallipall valib ise/ })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: 'Matemaatika' }));
    expect(meta().focus).toEqual({ kind: 'subject', subject: 'math' });

    fireEvent.click(screen.getByRole('radio', { name: 'Liitmine kuni 20' }));
    expect(meta().focus).toMatchObject({ kind: 'skill' });
    expect(screen.getByTestId('parent-preview')).toHaveTextContent('Harjutad: Liitmine kuni 20');

    fireEvent.click(screen.getByRole('radio', { name: /Lallipall valib ise/ }));
    expect(meta().focus).toBeNull();
  });

  it('opens on the focus of a save that had a PIN, and drops the PIN', async () => {
    setLearnerMeta({ focus: { kind: 'subject', subject: 'math' } });
    const stored = JSON.parse(localStorage.getItem(APP_KEY)!) as {
      state: Record<string, unknown>;
    };
    stored.state.parentPin = { salt: 'aa', hash: 'bb' };
    localStorage.setItem(APP_KEY, JSON.stringify(stored));
    await useGameStore.persist.rehydrate();

    renderModal();
    expect(screen.getByRole('radio', { name: 'Matemaatika' })).toBeChecked();
    useGameStore.getState().toggleSound();
    expect(localStorage.getItem(APP_KEY)).not.toContain('parentPin');
  });
});

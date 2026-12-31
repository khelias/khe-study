import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { getLocale, setLocale } from '../../../i18n';
import { useGameStore } from '../../../stores/gameStore';
import { learnerMeta, setLearnerMeta } from '../../../test/utils';
import { ParentScreen } from '../ParentScreen';

const renderParent = () =>
  render(
    <MemoryRouter>
      <ParentScreen />
    </MemoryRouter>,
  );
const learners = () => useGameStore.getState().learners.map((learner) => learner.displayName);

describe('ParentScreen', () => {
  beforeEach(() => {
    setLocale('et');
    useGameStore.getState().resetGame();
    useGameStore.setState({ soundEnabled: true, demoStarsEnabled: false });
  });

  it('adds a learner, who plays from then on, and removes one after asking', () => {
    renderParent();
    fireEvent.click(screen.getByRole('button', { name: 'Lisa mängija' }));
    fireEvent.change(screen.getByPlaceholderText('Näiteks Mari'), { target: { value: 'Mari' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvesta' }));
    expect(learners()).toContain('Mari');
    expect(useGameStore.getState().activeLearnerProfile.displayName).toBe('Mari');

    fireEvent.click(screen.getByRole('button', { name: 'Kustuta mängija: Mari' }));
    expect(learners()).toContain('Mari');
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Kustuta' }));
    expect(learners()).not.toContain('Mari');
  });

  it('gives a learner a name later, and the stars stay', () => {
    setLearnerMeta({ stars: 9 });
    renderParent();
    fireEvent.click(screen.getByRole('button', { name: 'Muuda nime: Mängija' }));
    const field = screen.getByPlaceholderText('Näiteks Mari');
    expect(field).toHaveValue('');
    fireEvent.change(field, { target: { value: 'Mari' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvesta' }));
    expect(screen.getByRole('heading', { name: 'Mari' })).toBeInTheDocument();
    expect(learnerMeta().stars).toBe(9);

    fireEvent.click(screen.getByRole('button', { name: 'Muuda nime: Mari' }));
    expect(screen.getByPlaceholderText('Näiteks Mari')).toHaveValue('Mari');
  });

  it('switches the sound, the free stars and the language', () => {
    renderParent();
    fireEvent.click(screen.getByRole('switch', { name: 'Heli' }));
    expect(useGameStore.getState().soundEnabled).toBe(false);
    fireEvent.click(screen.getByRole('switch', { name: 'Tasuta tähed poes' }));
    expect(useGameStore.getState().demoStarsEnabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'English' }));
    expect(getLocale()).toBe('en');
    expect(screen.getByRole('switch', { name: 'Sound' })).toBeInTheDocument();
  });

  it('opens the focus, and the statistics', () => {
    renderParent();
    fireEvent.click(screen.getByRole('button', { name: /^Mida laps harjutab/ }));
    expect(screen.getByTestId('parent-modal')).toHaveTextContent('Lallipall valib ise');
    fireEvent.click(screen.getByRole('button', { name: 'Sulge' }));
    fireEvent.click(screen.getByRole('button', { name: 'Tulemused' }));
    expect(screen.getByRole('dialog', { name: 'Tulemused' })).toBeInTheDocument();
  });

  it('allows telling what is played only after its message, and takes it back at once', () => {
    renderParent();
    const share = () => screen.getByRole('switch', { name: 'Aita mänge paremaks teha' });
    const shares = () => useGameStore.getState().sharesPlay;
    fireEvent.click(share());
    expect(screen.getByRole('dialog')).toHaveTextContent('Nime, vanust ega vastuseid ta ei saada.');
    fireEvent.click(within(screen.getByRole('dialog')).getByText('Tühista'));
    expect(shares()).toBe(false);
    fireEvent.click(share());
    fireEvent.click(screen.getByRole('button', { name: 'Olen lapsevanem ja luban' }));
    expect(shares()).toBe(true);
    fireEvent.click(share());
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(shares()).toBe(false);
  });

  it('deletes the progress only after asking', () => {
    setLearnerMeta({ stars: 9 });
    renderParent();
    fireEvent.click(screen.getByRole('button', { name: 'Kustuta kõik tulemused' }));
    expect(learnerMeta().stars).toBe(9);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Kustuta' }));
    expect(learnerMeta().stars).toBe(0);
  });
});

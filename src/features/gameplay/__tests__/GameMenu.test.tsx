import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../../i18n';
import { useGameStore } from '../../../stores/gameStore';
import { GameMenu } from '../GameMenu';

const renderMenu = (gameType: string) => {
  const on = {
    onToggleSound: vi.fn(),
    onShowDescription: vi.fn(),
    onLevelClick: vi.fn(),
    onReturnToMenu: vi.fn(),
    onClose: vi.fn(),
  };
  render(
    <MemoryRouter>
      <GameMenu gameType={gameType} level={3} soundEnabled {...on} />
    </MemoryRouter>,
  );
  return on;
};

describe('GameMenu', () => {
  beforeEach(() => setLocale('et'));

  it('holds the sound, the help, the level and the ways out', () => {
    const on = renderMenu('letter_match');
    const sound = screen.getByRole('switch', { name: 'Heli' });
    expect(sound).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(sound);
    expect(on.onToggleSound).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Mängu reeglid' }));
    expect(on.onShowDescription).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Muuda taset: 3' }));
    expect(on.onLevelClick).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Välju mängust' }));
    expect(on.onReturnToMenu).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: 'Lapsevanemale' })).toHaveAttribute('href', '/parent');
    expect(screen.getAllByRole('switch')).toHaveLength(1);
  });

  it('goes on with the game on its button and on Escape', () => {
    const on = renderMenu('letter_match');
    fireEvent.click(screen.getByRole('button', { name: 'Mängi edasi' }));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(on.onClose).toHaveBeenCalledTimes(2);
  });

  it('turns the words of the picture pairs on and off', () => {
    renderMenu('picture_pairs');
    const words = screen.getByRole('switch', { name: 'Pildid ja sõnad' });
    fireEvent.click(words);
    const variant = () =>
      useGameStore.getState().activeLearnerProfile.mechanicPreference.picture_pairs?.variant;
    expect(variant()).toBe('emoji_only');
    fireEvent.click(words);
    expect(variant()).toBe('emoji_word');
  });
});

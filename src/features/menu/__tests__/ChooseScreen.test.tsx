import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setLocale } from '../../../i18n';
import { useGameStore } from '../../../stores/gameStore';
import { ChooseScreen } from '../ChooseScreen';

const renderChoose = () =>
  render(
    <MemoryRouter>
      <ChooseScreen />
    </MemoryRouter>,
  );
const sections = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

describe('ChooseScreen', () => {
  beforeEach(() => {
    setLocale('et');
    useGameStore.setState({ soundEnabled: false, favouriteGameIds: ['addition_snake'] });
  });

  it('lists favourites, then every category', () => {
    renderChoose();
    expect(sections()).toEqual([
      'Lemmikud',
      'Keelemängud',
      'Matemaatika',
      'Nuputamine',
      'Mälu',
      'Loodus',
      'Niisama lõbuks',
    ]);
  });

  it("shows a game by its thing and a mechanic's variant by the mechanic's", () => {
    renderChoose();
    const thing = (name: RegExp) =>
      screen.getByRole('button', { name }).querySelector('img')?.dataset.thing;
    expect(thing(/^Kaalud - .* - Tase 1$/)).toBe('balance-scale');
    expect(thing(/^Liitmismadu - /)).toBe('math-snake');
    expect(thing(/^Numbrimadu - .* - 6 harjutust$/)).toBe('math-snake');
  });

  it("opens a mechanic's packs", () => {
    renderChoose();
    fireEvent.click(screen.getByRole('button', { name: /^Numbrimadu - / }));
    const dialog = screen.getByRole('dialog', { name: 'Numbrimadu' });
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(6);
    expect(within(dialog).getAllByText('Tase 1')).toHaveLength(6);
  });

  it('names no level of a race, which has none', () => {
    useGameStore.setState({ favouriteGameIds: ['addition_fact_drill_within_20'] });
    renderChoose();
    expect(screen.getByRole('button', { name: /^Liitmisjooks/ })).not.toHaveAccessibleName(/Tase/);
    fireEvent.click(screen.getByRole('button', { name: /^Võidujooks - / }));
    const dialog = screen.getByRole('dialog', { name: 'Võidujooks' });
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(8);
    expect(within(dialog).queryByText(/Tase/)).toBeNull();
  });

  it('has no favourites section until one is picked', () => {
    useGameStore.setState({ favouriteGameIds: [] });
    renderChoose();
    expect(sections()).not.toContain('Lemmikud');
    fireEvent.click(screen.getByRole('button', { name: 'Muuda lemmikuid' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Kaalud' }));
    fireEvent.click(screen.getByRole('button', { name: 'Salvesta' }));
    expect(useGameStore.getState().favouriteGameIds).toEqual(['balance_scale']);
    expect(sections()[0]).toBe('Lemmikud');
  });
});

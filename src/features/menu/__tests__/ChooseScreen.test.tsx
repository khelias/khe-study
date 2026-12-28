import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setLocale } from '../../../i18n';
import { STAGE } from '../../../learner/schoolStage';
import { useGameStore } from '../../../stores/gameStore';
import { ChooseScreen } from '../ChooseScreen';
import { MENU_ITEMS } from '../menuItems';

const Address = () => {
  const { pathname, search } = useLocation();
  return <p>{pathname + search}</p>;
};
const renderChoose = () =>
  render(
    <MemoryRouter>
      <ChooseScreen />
    </MemoryRouter>,
  );
const headings = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
const playEach = (...gameIds: string[]) =>
  gameIds.forEach((id) => useGameStore.getState().recordGameStart(id));
const tileNames = (region: string) =>
  within(screen.getByRole('region', { name: region }))
    .getAllByRole('button')
    .map((tile) => tile.textContent.replace(/\u00AD/g, ''));
const openPacks = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`^${name} - `) }));
  return within(screen.getByRole('dialog', { name }));
};
const packNames = (dialog: ReturnType<typeof within>) =>
  within(dialog.getByRole('list'))
    .getAllByRole('button')
    .map((pack) => pack.textContent);

describe('ChooseScreen', () => {
  beforeEach(() => {
    setLocale('et');
    useGameStore.getState().resetGame();
    useGameStore.setState({ soundEnabled: false });
  });

  it('shows a new child every game on one list', () => {
    renderChoose();
    expect(headings()).toEqual(['Kõik mängud', 'Proovi uut']);
    expect(tileNames('Kõik mängud')).toHaveLength(MENU_ITEMS.length);
  });

  it('puts the three games the child plays the most first, and shows none twice', () => {
    playEach('balance_scale', 'lallipall', 'lallipall', 'own_forest', 'pattern', 'pattern');
    playEach('addition_snake', 'subtraction_snake', 'subtraction_snake');
    renderChoose();
    expect(headings()).toEqual(['Sinu mängud', 'Proovi uut', 'Veel mänge']);
    expect(tileNames('Sinu mängud')).toEqual(['Numbrimadu', 'Laulurong', 'Lenda, Lallipall!']);
    const more = tileNames('Veel mänge');
    expect(more).toHaveLength(MENU_ITEMS.length - 3);
    expect(more).not.toContain('Numbrimadu');
  });

  it('has the drafts to try, and only those with words of the language', () => {
    render(
      <MemoryRouter initialEntries={['/choose']}>
        <Routes>
          <Route path="/choose" element={<ChooseScreen />} />
          <Route path="/games/:slug" element={<Address />} />
        </Routes>
      </MemoryRouter>,
    );
    expect(tileNames('Proovi uut')).toEqual(['Lallipall ja sõbrad', 'Laulurongi pere']);
    fireEvent.click(screen.getByRole('button', { name: /^Laulurongi pere - / }));
    expect(screen.getByText('/games/pattern?proov')).toBeInTheDocument();
    cleanup();
    setLocale('en');
    renderChoose();
    expect(tileNames('Try something new')).toEqual(['Song train family']);
  });

  it("shows a game by its thing and a mechanic's card by the mechanic's", () => {
    renderChoose();
    const thing = (name: RegExp) =>
      screen.getByRole('button', { name }).querySelector('img')?.dataset.thing;
    expect(thing(/^Kaalud - .* - Tase 1$/)).toBe('balance-scale');
    expect(thing(/^Numbrimadu - .* - 6 harjutust$/)).toBe('math-snake');
  });

  it("offers the sums of the child's school stage, and the others behind a button", () => {
    useGameStore.getState().setSchoolStage(STAGE.kindergarten);
    renderChoose();
    const dialog = openPacks('Võidujooks');
    expect(packNames(dialog)).toEqual(['+kuni 20', '−kuni 20']);
    fireEvent.click(dialog.getByRole('button', { name: 'Näita kõiki' }));
    expect(packNames(dialog)).toHaveLength(8);
    expect(dialog.getByRole('button', { name: /^Liitmisjooks 100 - / })).toHaveFocus();
    expect(dialog.queryByRole('button', { name: 'Näita kõiki' })).toBeNull();
  });

  it('keeps the focus in the sheet when more packs have come', () => {
    useGameStore.getState().setSchoolStage(STAGE.kindergarten);
    renderChoose();
    const dialog = openPacks('Võidujooks');
    fireEvent.click(dialog.getByRole('button', { name: 'Näita kõiki' }));
    const close = dialog.getByRole('button', { name: 'Sulge' });
    const last = dialog.getByRole('button', { name: /^Jagamisjooks 1–10 - / });
    last.focus();
    fireEvent.keyDown(last, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(last).toHaveFocus();
  });

  it('names a pack without sums by its own thing', () => {
    renderChoose();
    const dialog = openPacks('Haraka mälumäng');
    const sums = dialog.getByRole('button', { name: /^Haraka summad - / });
    expect(sums.querySelector('img')?.dataset.thing).toBe('memory-math');
    expect(sums).toHaveTextContent('Haraka summad');
  });
});

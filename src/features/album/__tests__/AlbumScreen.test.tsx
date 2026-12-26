import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setLocale } from '../../../i18n';
import { ACHIEVEMENTS } from '../../../engine/achievements';
import { useGameStore } from '../../../stores/gameStore';
import { AlbumScreen } from '../AlbumScreen';
import { CAMPS, createCamps } from '../../../meta/camps';
import { setCamps, setLearner, setLearnerMeta } from '../../../test/utils';

const DAY = 86_400_000;

describe('AlbumScreen', () => {
  beforeEach(() => {
    setLocale('et');
    setCamps(createCamps());
    setLearner({ songs: [] });
  });

  it('shows each path sticker with its game and day, after the achievements', () => {
    const now = Date.now();
    setLearnerMeta({
      album: [
        { stickerId: 'fox', gameId: 'balance_scale', earnedAt: now },
        { stickerId: 'hedgehog', gameId: 'letter_match', earnedAt: now - DAY },
      ],
      achievements: ['first_game'],
    });
    render(
      <MemoryRouter>
        <AlbumScreen />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Minu kleepsud' })).toBeInTheDocument();
    const stickers = screen.getAllByTestId('album-sticker');
    expect(stickers.map((s) => s.textContent)).toEqual([
      expect.stringMatching(/Rebane.*Kaalud, täna$/),
      expect.stringMatching(/Siil.*Tähedetektiiv, eile$/),
    ]);

    const path = screen.getByRole('region', { name: 'Loomakleepsud' });
    expect(path).toHaveTextContent('Loomakleepsud2');
    expect(within(path).getAllByRole('listitem')).toHaveLength(2);

    const achievements = screen.getByRole('region', { name: 'Võidukleepsud' });
    expect(achievements).toHaveTextContent(`1 / ${Object.keys(ACHIEVEMENTS).length}`);
    expect(screen.getByTestId('album-achievement')).toHaveTextContent('Esimene mäng');
    expect(screen.getByRole('link', { name: 'Tagasi avalehele' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('region', { name: 'Valmis laagrid' })).toBeNull();
  });

  it('begins with the songs the child kept, and asks before it throws one away', () => {
    const owl = [{ who: 'owl', height: 4 }] as const;
    setLearner({ songs: [[{ who: 'bear', height: 0 }], owl] });
    render(
      <MemoryRouter>
        <AlbumScreen />
      </MemoryRouter>,
    );
    const rows = () =>
      screen.queryAllByTestId('my-song-row').map((row) => row.getAttribute('aria-label'));
    expect(screen.getAllByRole('region')[0]).toHaveAccessibleName('Minu laulud');
    expect(rows()).toEqual(['2. laul: öökull', '1. laul: karu']);
    fireEvent.click(screen.getAllByRole('button', { name: 'Laula' })[0]!);
    expect(screen.getByRole('button', { name: 'Lõpeta laul' })).toBeInTheDocument();

    const bin = () =>
      fireEvent.click(screen.getAllByRole('button', { name: 'Viska laul ära' })[1]!);
    bin();
    expect(screen.queryByRole('button', { name: 'Lõpeta laul' })).toBeNull();
    fireEvent.click(screen.getAllByRole('button', { name: 'Tühista' })[0]!);
    expect(rows()).toHaveLength(2);
    bin();
    fireEvent.click(screen.getByRole('button', { name: 'Viska ära' }));
    expect(useGameStore.getState().activeLearnerProfile.songs).toEqual([owl]);
    expect(rows()).toEqual(['1. laul: öökull']);
  });

  it('leads to the camps that are full', () => {
    const { small, big } = CAMPS.summer;
    setCamps({ things: { ...createCamps().things, summer: [...small, big], autumn: ['kettle'] } });
    render(
      <MemoryRouter>
        <AlbumScreen />
      </MemoryRouter>,
    );
    const camps = within(screen.getByRole('region', { name: 'Valmis laagrid' }));
    expect(camps.getAllByRole('link')).toHaveLength(1);
    expect(camps.getByRole('link', { name: 'Suvelaager' })).toHaveAttribute(
      'href',
      '/camps/summer',
    );
  });

  it('says what an achievement still ahead takes', () => {
    setLearnerMeta({ album: [], achievements: [] });
    render(
      <MemoryRouter>
        <AlbumScreen />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('region', { name: 'Loomakleepsud' })).toBeNull();
    expect(screen.queryByTestId('album-achievement')).toBeNull();
    const ahead = screen.getAllByTestId('album-achievement-ahead');
    expect(ahead).toHaveLength(Object.keys(ACHIEVEMENTS).length);
    fireEvent.click(within(ahead[0]!).getByRole('button'));
    expect(screen.getByRole('dialog')).toHaveTextContent(/0 \/ \d+/);
  });
});

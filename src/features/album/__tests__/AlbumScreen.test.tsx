import { MemoryRouter } from 'react-router-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setLocale } from '../../../i18n';
import { ACHIEVEMENTS } from '../../../engine/achievements';
import { AlbumScreen } from '../AlbumScreen';
import { setLearnerMeta } from '../../../test/utils';

const DAY = 86_400_000;

describe('AlbumScreen', () => {
  beforeEach(() => setLocale('et'));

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
    expect(screen.getByRole('heading', { level: 1, name: 'Minu album' })).toBeInTheDocument();
    const stickers = screen.getAllByTestId('album-sticker');
    expect(stickers.map((s) => s.textContent)).toEqual([
      expect.stringMatching(/Rebane.*Kaalud, täna$/),
      expect.stringMatching(/Siil.*Tähedetektiiv, eile$/),
    ]);

    const path = screen.getByRole('region', { name: 'Mängude kleepsud' });
    expect(path).toHaveTextContent('Mängude kleepsud2');
    expect(within(path).getAllByRole('listitem')).toHaveLength(2);

    const achievements = screen.getByRole('region', { name: 'Saavutuste kleepsud' });
    expect(achievements).toHaveTextContent(`1 / ${Object.keys(ACHIEVEMENTS).length}`);
    expect(screen.getByTestId('album-achievement')).toHaveTextContent('Esimene samm');
    expect(screen.getByRole('link', { name: 'Tagasi kaardile' })).toHaveAttribute('href', '/map');
  });

  it('says what an achievement still ahead takes', () => {
    setLearnerMeta({ album: [], achievements: [] });
    render(
      <MemoryRouter>
        <AlbumScreen />
      </MemoryRouter>,
    );
    expect(screen.queryByRole('region', { name: 'Mängude kleepsud' })).toBeNull();
    expect(screen.queryByTestId('album-achievement')).toBeNull();
    const ahead = screen.getAllByTestId('album-achievement-ahead');
    expect(ahead).toHaveLength(Object.keys(ACHIEVEMENTS).length);
    fireEvent.click(within(ahead[0]!).getByRole('button'));
    expect(screen.getByRole('dialog')).toHaveTextContent(/0 \/ \d+/);
  });
});

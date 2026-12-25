import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { setLocale } from '../../../i18n';
import { THEME_CATALOG } from '../../../meta/themeCatalog';
import { useGameStore } from '../../../stores/gameStore';
import { ThemeShopSection } from '../ThemeShopSection';
import { learnerMeta, setLearnerMeta } from '../../../test/utils';

function resetLearnerTheme() {
  const learner = useGameStore.getState().activeLearnerProfile;
  const next = { ...learner, preferences: { ...learner.preferences, theme: undefined } };
  useGameStore.setState({
    learners: [next],
    activeLearnerId: next.id,
    activeLearnerProfile: next,
    soundEnabled: false,
  });
  setLearnerMeta({ ownedThemeIds: [] });
}

describe('ThemeShopSection', () => {
  beforeEach(() => {
    setLocale('et');
    resetLearnerTheme();
  });

  it('renders one card per catalog theme', () => {
    setLearnerMeta({ stars: 0 });
    render(<ThemeShopSection />);
    expect(screen.getAllByRole('listitem')).toHaveLength(THEME_CATALOG.length);
    for (const theme of THEME_CATALOG) {
      expect(screen.getByText(theme.name.et)).toBeInTheDocument();
    }
  });

  it('shows the default theme as in use when nothing is applied', () => {
    render(<ThemeShopSection />);
    expect(screen.getByRole('button', { name: 'Taust Klassikaline on kasutusel' })).toBeDisabled();
  });

  it('buys a theme and marks it in use', () => {
    setLearnerMeta({ stars: 30 });
    render(<ThemeShopSection />);

    fireEvent.click(screen.getByRole('button', { name: 'Osta taust Meri, hind 30 tähte' }));

    expect(screen.getByRole('button', { name: 'Taust Meri on kasutusel' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Võta taust Klassikaline kasutusele' }),
    ).toBeEnabled();
    expect(learnerMeta().stars).toBe(0);
  });

  it('disables buying when stars are short', () => {
    setLearnerMeta({ stars: 29 });
    render(<ThemeShopSection />);

    const buy = screen.getByRole('button', { name: 'Osta taust Meri, hind 30 tähte' });
    expect(buy).toBeDisabled();
    expect(buy).toHaveAttribute('title', 'Tähti on veel vähe');
  });

  it('switches back to an owned theme', () => {
    setLearnerMeta({ stars: 0, ownedThemeIds: ['sea'] });
    render(<ThemeShopSection />);

    fireEvent.click(screen.getByRole('button', { name: 'Võta taust Meri kasutusele' }));

    expect(useGameStore.getState().activeLearnerProfile.preferences.theme).toBe('sea');
    expect(screen.getByRole('button', { name: 'Taust Meri on kasutusel' })).toBeDisabled();
  });
});

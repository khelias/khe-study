import { act, cleanup, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../../i18n';
import type { Stats } from '../../../types/stats';
import { StatsModal } from '../StatsModal';
import { useGameStore } from '../../../stores/gameStore';
import { setLearnerMeta } from '../../../test/utils';

const stats: Stats = {
  gamesPlayed: 3,
  correctAnswers: 8,
  wrongAnswers: 2,
  totalScore: 120,
  maxStreak: 4,
  currentStreak: 1,
  maxLevels: {
    shape_shift: 4,
  },
  gamesByType: {
    shape_shift: 3,
  },
  totalTimePlayed: 180,
  lastPlayed: 123,
  collectedStars: 6,
  maxSnakeLength: 0,
};

describe('StatsModal', () => {
  beforeEach(() => {
    setLocale('et');
  });

  it('shows curriculum metadata in progress surfaces', () => {
    render(<StatsModal stats={stats} unlockedAchievements={[]} onClose={vi.fn()} />);

    const metadataRows = screen.getAllByText('Kujundipildid · lihtne / keskmine / raske');

    expect(metadataRows.length).toBeGreaterThanOrEqual(2);
  });

  it('keeps the spendable balance apart from lifetime earned stars', () => {
    setLearnerMeta({ stars: 2 });
    render(<StatsModal stats={stats} unlockedAchievements={[]} onClose={vi.fn()} />);

    const balanceCard = screen.getByText('Kasutatavad tähed').parentElement;
    const lifetimeCard = screen.getByText('Kokku teenitud tähed').parentElement;

    expect(balanceCard).toHaveTextContent('2');
    expect(lifetimeCard).toHaveTextContent('6');
  });

  it('tells the parent which sums go wrong, and nothing while none does', () => {
    const show = () =>
      render(<StatsModal stats={stats} unlockedAchievements={[]} onClose={vi.fn()} />);
    show();
    expect(screen.queryByTestId('weak-sums')).toBeNull();
    cleanup();
    const { activeLearnerProfile } = useGameStore.getState();
    const [skill, mastery] = Object.entries(activeLearnerProfile.skillMastery)[0] ?? ['times', {}];
    act(() => {
      useGameStore.setState({
        activeLearnerProfile: {
          ...activeLearnerProfile,
          skillMastery: {
            [skill]: {
              ...mastery,
              factsKnown: { '7x8': { attempts: 4, correct: 1, lastSeen: 0 } },
            } as never,
          },
        },
      });
    });
    show();
    expect(screen.getByTestId('weak-sums')).toHaveTextContent('7 × 81 / 4');
  });
});

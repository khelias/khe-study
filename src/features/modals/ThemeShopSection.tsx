/**
 * Theme cards in the shop: buy a theme with stars, or switch to an owned one.
 */

import React from 'react';
import { Check } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { useGameAudio } from '../../hooks/useGameAudio';
import { isThemeOwned } from '../../meta/inventory';
import { THEME_CATALOG } from '../../meta/themeCatalog';
import type { ThemeDefinition } from '../../meta/types';
import { Thing } from '../../components/pictures/Thing';
import { themeCssVariables, useAppliedTheme } from '../theme/useAppliedTheme';

export const ThemeShopSection: React.FC = () => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const locale = getLocale();
  const stars = useGameStore((state) => state.activeLearnerProfile.meta.stars);
  const ownedThemeIds = useGameStore((state) => state.activeLearnerProfile.meta.ownedThemeIds);
  const buyTheme = useGameStore((state) => state.buyTheme);
  const applyTheme = useGameStore((state) => state.applyTheme);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const { playClick } = useGameAudio(soundEnabled);
  const appliedTheme = useAppliedTheme();

  const renderAction = (theme: ThemeDefinition, name: string) => {
    if (theme.id === appliedTheme.id) {
      return (
        <button
          type="button"
          disabled
          aria-label={formatText(t.shop.themeInUseLabel).replace('{name}', name)}
          className="ui-btn w-full px-2"
        >
          <Check size={20} strokeWidth={3} aria-hidden className="text-ok" />
          {formatText(t.shop.themeInUse)}
        </button>
      );
    }
    if (isThemeOwned(theme, ownedThemeIds)) {
      return (
        <button
          type="button"
          onClick={() => {
            playClick();
            applyTheme(theme.id);
          }}
          aria-label={formatText(t.shop.useThemeLabel).replace('{name}', name)}
          className="ui-btn w-full px-2"
        >
          {formatText(t.shop.useTheme)}
        </button>
      );
    }
    const affordable = stars >= theme.cost;
    return (
      <button
        type="button"
        onClick={() => {
          playClick();
          buyTheme(theme.id);
        }}
        disabled={!affordable}
        aria-label={formatText(t.shop.buyThemeLabel)
          .replace('{name}', name)
          .replace('{cost}', String(theme.cost))}
        title={affordable ? undefined : formatText(t.shop.notEnoughStars)}
        className="ui-btn w-full gap-1 px-2 tabular-nums"
      >
        <Thing name="star-gold" size={28} className={affordable ? '' : 'opacity-50 grayscale'} />
        {theme.cost}
      </button>
    );
  };

  return (
    <section aria-labelledby="shop-themes-title">
      <h3 id="shop-themes-title" className="sr-only">
        {formatText(t.shop.themes)}
      </h3>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-5">
        {THEME_CATALOG.map((theme) => {
          const name = theme.name[locale];
          return (
            <li key={theme.id} className="flex flex-col gap-2 text-center">
              <div
                aria-hidden
                className="app-bg h-28 rounded-xl"
                style={{
                  ...themeCssVariables(theme),
                  backgroundSize: 'cover',
                  backgroundPosition: 'center bottom',
                  backgroundRepeat: 'no-repeat',
                }}
              />
              <span className="text-lg font-bold leading-tight">{name}</span>
              {renderAction(theme, name)}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

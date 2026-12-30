/** The way out of a track, a game for two or the hats, and of the map. */
import React from 'react';
import { ArrowLeft, Home } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export const Back: React.FC<{
  onClick: () => void;
  /** It leads out of the game, not to the map. */
  home?: boolean;
}> = ({ onClick, home = false }) => {
  const words = useTranslation().games.lallipall;
  const Icon = home ? Home : ArrowLeft;
  return (
    <button
      type="button"
      className="ui-icon-btn shrink-0"
      aria-label={home ? words.home : words.back}
      onClick={onClick}
    >
      <Icon size={26} strokeWidth={2.8} aria-hidden />
    </button>
  );
};

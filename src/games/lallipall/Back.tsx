/** The way out of a track, a game for two or the hats, and of the map. */
import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

export const Back: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    className="ui-icon-btn shrink-0"
    aria-label={useTranslation().games.lallipall.back}
    onClick={onClick}
  >
    <ArrowLeft size={26} strokeWidth={2.8} aria-hidden />
  </button>
);

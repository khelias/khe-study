/** The drafts that stand beside a live game (`isDraft`), for children to try before one takes its place. */
import React from 'react';
import { getLocale } from '../../i18n';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { GameTile } from './GameTile';
import { MENU_ITEMS } from './menuItems';

/** Lallipall's draft has its own words, in Estonian only. */
const DRAFTS = [{ id: 'lallipall', only: 'et' }] as const;

export const Drafts: React.FC<{ onPlay: (gameId: string) => void }> = ({ onPlay }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const locale = getLocale();
  const drafts = DRAFTS.filter(({ only }) => only === locale);
  if (drafts.length === 0) return null;
  return (
    <section aria-labelledby="choose-drafts" className="mb-6">
      <h2 id="choose-drafts" className="ui-heading mb-2.5">
        {formatText(t.drafts.title)}
      </h2>
      <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] sm:gap-3.5">
        {drafts.map(({ id }) => (
          <li key={id}>
            <GameTile
              item={MENU_ITEMS.find((item) => item.id === id)!}
              draft={t.drafts[id]}
              onClick={() => onPlay(id)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
};

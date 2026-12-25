import React from 'react';
import { Check } from 'lucide-react';
import { Thing } from '../../components/pictures/Thing';
import { menuObject } from '../../games/menuObject';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { GamePath } from '../../meta/types';
import { gameTitle, playLabel } from './gameTitle';

/** The path's three games in a row, a done one ticked; on home each open one can be played. */
export const PathTray: React.FC<{
  path: GamePath;
  /** The one the big button plays. */
  next?: number | null;
  onPlay?: (slot: number, gameId: string) => void;
  title: string;
}> = ({ path, next = null, onPlay, title }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  return (
    <ol aria-label={title} data-testid="path-tray" className="ui-card flex gap-2.5 px-3 py-2.5">
      {path.slots.map(({ gameId, done }, index) => {
        const picture = (
          <Thing name={menuObject(gameId)} size={56} className={done ? 'opacity-60' : ''} />
        );
        return (
          <li
            key={index}
            data-testid={`path-slot-${index}`}
            data-state={done ? 'done' : index === next ? 'next' : 'later'}
            aria-label={`${formatText((done ? t.path.roundDone : t.path.round).replace('{n}', String(index + 1)))}: ${formatText(gameTitle(t, gameId))}`}
            className="relative"
          >
            {onPlay && !done ? (
              <button
                type="button"
                data-testid={`path-play-${index}`}
                // The big button plays the next one for everyone else.
                {...(index === next
                  ? { tabIndex: -1, 'aria-hidden': true }
                  : { 'aria-label': formatText(playLabel(t, gameId)) })}
                onClick={() => onPlay(index, gameId)}
                className={`grid size-16 place-items-center rounded-xl bg-sunken ${index === next ? 'outline-4 outline-sun' : ''}`}
              >
                {picture}
              </button>
            ) : (
              <span className="grid size-16 place-items-center rounded-xl bg-sunken">
                {picture}
              </span>
            )}
            {done && (
              <span className="absolute -right-1.5 -top-2 grid size-7 place-items-center rounded-full bg-study text-white">
                <Check size={18} strokeWidth={4} aria-hidden />
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
};

import React from 'react';
import { Check } from 'lucide-react';
import { Thing } from '../../components/pictures/Thing';
import { menuObject } from '../../games/menuObject';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { GamePath } from '../../meta/types';
import { isOpenFree } from '../../meta/path';
import { slotTitle } from './gameTitle';

/** The path's three games in a row at a round's end, a done one ticked. */
export const PathTray: React.FC<{ path: GamePath; title: string }> = ({ path, title }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  return (
    <ol aria-label={title} data-testid="path-tray" className="ui-card flex gap-2.5 px-3 py-2.5">
      {path.slots.map((slot, index) => {
        const { gameId, done } = slot;
        return (
          <li
            key={index}
            data-testid={`path-slot-${index}`}
            data-state={done ? 'done' : 'later'}
            aria-label={formatText(`${slotTitle(t, slot)}${done ? `, ${t.path.gameDone}` : ''}`)}
            className="relative"
          >
            <span className="grid size-16 place-items-center rounded-xl bg-sunken">
              <Thing
                name={isOpenFree(slot) ? 'star-gold' : menuObject(gameId)}
                size={56}
                className={done ? 'opacity-60' : ''}
              />
            </span>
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

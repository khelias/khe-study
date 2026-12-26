import React from 'react';
import { Thing } from '../../components/pictures/Thing';
import { gameHasLevels } from '../../games/data';
import { menuObject } from '../../games/menuObject';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { breakable } from './gameTitle';
import type { MenuItem } from './menuItems';

/** One game, or a mechanic with its harjutused, in the picker. */
export const GameTile: React.FC<{ item: MenuItem; onClick: () => void }> = ({ item, onClick }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const getLevelForGame = useGameStore((state) => state.getLevelForGame);
  const config = item.kind === 'game' ? item.game : item.mechanic;
  const copy =
    item.kind === 'game'
      ? t.games[config.id as keyof typeof t.games]
      : t.mechanics[config.id as keyof typeof t.mechanics];
  const title = formatText(copy?.title ?? config.title);
  const description = formatText(copy?.desc ?? config.desc);
  const more =
    item.kind === 'game'
      ? gameHasLevels(config.id)
        ? `${formatText(t.level)} ${getLevelForGame(config.id)}`
        : null
      : (item.packCount === 1
          ? t.menuSpecific.packCount_one
          : t.menuSpecific.packCount_other
        ).replace('{count}', String(item.packCount));
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={[title, description, more].filter(Boolean).join(' - ')}
      className="ui-card flex w-full flex-col items-center px-1.5 pb-3 pt-1 transition-transform duration-100 active:scale-95"
    >
      <Thing name={menuObject(config.id)} size={96} />
      <span className="flex min-h-9 w-full items-center justify-center text-center text-[15px] font-bold leading-[1.15] [overflow-wrap:anywhere]">
        {breakable(t, title)}
      </span>
    </button>
  );
};

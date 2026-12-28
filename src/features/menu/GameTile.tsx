import React from 'react';
import { Thing } from '../../components/pictures/Thing';
import { gameHasLevels } from '../../games/data';
import { menuObject } from '../../games/menuObject';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { fill } from '../../utils/fill';
import { breakable } from './gameTitle';
import type { MenuItem } from './menuItems';

interface GameTileProps {
  item: MenuItem;
  /** One of the child's own games, with a larger picture. */
  own?: boolean;
  /** Marked as not played yet. */
  fresh?: boolean;
  /** What a draft of the game is called and what is new in it. */
  draft?: { title: string; desc: string };
  onClick: () => void;
}

/** One game, or a mechanic with its harjutused, in the picker. */
export const GameTile: React.FC<GameTileProps> = ({
  item,
  own = false,
  fresh = false,
  draft,
  onClick,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const getLevelForGame = useGameStore((state) => state.getLevelForGame);
  const { id, config, packs } = item;
  const shared = packs.length > 1;
  const copy =
    draft ??
    (shared ? t.mechanics[id as keyof typeof t.mechanics] : t.games[id as keyof typeof t.games]);
  const title = formatText(copy?.title ?? config.title);
  const description = formatText(copy?.desc ?? config.desc);
  const level =
    !draft && gameHasLevels(id) ? `${formatText(t.level)} ${getLevelForGame(id)}` : null;
  const more = shared ? fill(t.menuSpecific.packCount, { count: packs.length }) : level;
  const isNew = fresh ? formatText(t.menuSpecific.newGame) : null;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={[title, description, more, isNew].filter(Boolean).join(' - ')}
      className="ui-card relative flex h-full w-full flex-col items-center overflow-hidden pb-2.5 transition-transform duration-100 active:scale-95"
    >
      <Thing
        name={menuObject(id)}
        size={own ? 104 : 82}
        className={own ? 'max-[359px]:size-20 sm:size-40' : 'sm:size-24'}
      />
      <span
        className={`flex min-h-9 w-full items-center justify-center px-1.5 text-center text-[15px] font-bold leading-[1.15] [overflow-wrap:anywhere] max-[359px]:text-sm ${own ? 'sm:text-xl' : 'sm:text-base'}`}
      >
        {breakable(t, title)}
      </span>
      {isNew && (
        <span className="ui-pill absolute right-2 top-2 bg-study text-surface">{isNew}</span>
      )}
    </button>
  );
};

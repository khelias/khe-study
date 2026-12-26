/** Every game to pick from, by subject, with the child's favourites first. */
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Pencil } from 'lucide-react';
import { Page } from '../../components/shared';
import { cardOf, GAME_CONFIG, gameHasLevels, MECHANICS } from '../../games/data';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { isOpenFree, parsePathSlot } from '../../meta/path';
import { gameIdToSlug, pathRoundUrl } from '../../utils/gameSlug';
import { FROM_CHOOSE } from '../routing/useLeaveGame';
import { PackPickerModal } from '../modals/PackPickerModal';
import { FavouritesDialog } from './FavouritesDialog';
import { GameTile } from './GameTile';
import { CATEGORY_ITEMS, type MenuItem } from './menuItems';
import { subjectName } from './focusTopic';

export const ChooseScreen: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const favouriteGameIds = useGameStore((state) => state.favouriteGameIds);
  const gamesByType = useGameStore((state) => state.activeLearnerProfile.meta.stats.gamesByType);
  const getLevelForGame = useGameStore((state) => state.getLevelForGame);
  const { playClick } = useGameAudio(useGameStore((state) => state.soundEnabled));
  const [mechanicId, setMechanicId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  /** The path's place the child picks a game for, when it came from there. */
  const asked = parsePathSlot(useSearchParams()[0].get('path'));
  const path = useGameStore((state) => state.activeLearnerProfile.meta.path);
  const slot = asked !== null && isOpenFree(path?.slots[asked]) ? asked : null;

  const start = (gameId: string) => {
    playClick();
    const url = slot === null ? `/games/${gameIdToSlug(gameId)}` : pathRoundUrl(gameId, slot);
    void navigate(url, { state: FROM_CHOOSE });
  };

  const favourites = favouriteGameIds.flatMap((id): MenuItem[] => {
    const game = GAME_CONFIG[id];
    return game ? [{ kind: 'game', game }] : [];
  });
  const sections = [
    ...(favourites.length > 0
      ? [{ id: 'favourites', name: formatText(t.menu.favourites), items: favourites }]
      : []),
    ...CATEGORY_ITEMS.map(({ category, items }) => ({
      id: category.id,
      name: formatText(subjectName(t, category.id)),
      items,
    })),
  ];
  const mechanic = mechanicId ? MECHANICS[mechanicId] : undefined;

  return (
    <Page
      title={formatText(slot === null ? t.home.choose : t.path.free)}
      wide
      links
      keepsPlace
      action={
        <button
          type="button"
          onClick={() => {
            playClick();
            setEditing(true);
          }}
          className="ui-icon-btn shrink-0"
          aria-label={formatText(t.menuSpecific.editFavourites)}
          title={formatText(t.menuSpecific.editFavourites)}
        >
          <Pencil size={20} strokeWidth={2.5} aria-hidden />
        </button>
      }
    >
      {sections.map(({ id, name, items }) => (
        <section key={id} aria-labelledby={`choose-${id}`} className="mb-7">
          <h2 id={`choose-${id}`} className="ui-heading mb-2.5">
            {name}
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] sm:gap-3.5">
            {items.map((item) => {
              const key = item.kind === 'game' ? item.game.id : item.mechanic.id;
              return (
                <li key={key}>
                  <GameTile
                    item={item}
                    onClick={() => {
                      if (item.kind === 'game') {
                        start(item.game.id);
                        return;
                      }
                      playClick();
                      setMechanicId(item.mechanic.id);
                    }}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {editing && <FavouritesDialog onClose={() => setEditing(false)} />}
      {mechanic && (
        <PackPickerModal
          mechanicConfig={mechanic}
          bindings={Object.values(GAME_CONFIG)
            .filter((conf) => cardOf(conf) === mechanic)
            .map((conf) => ({
              config: conf,
              level: gameHasLevels(conf.id) ? getLevelForGame(conf.id) : null,
              isNew: !gamesByType?.[conf.id],
            }))}
          onSelect={(gameId) => {
            setMechanicId(null);
            start(gameId);
          }}
          onClose={() => setMechanicId(null)}
        />
      )}
    </Page>
  );
};

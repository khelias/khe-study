/** Every game to pick from, with those the child plays the most first. */
import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Page } from '../../components/shared';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { stageOf } from '../../learner/schoolStage';
import { useGameStore } from '../../stores/gameStore';
import { isOpenFree, parsePathSlot } from '../../meta/path';
import { DRAFT_PARAM } from '../../utils/draft';
import { gameIdToSlug, pathRoundUrl } from '../../utils/gameSlug';
import { FROM_CHOOSE } from '../routing/useLeaveGame';
import { PackPickerModal } from '../modals/PackPickerModal';
import { Drafts } from './Drafts';
import { GameTile } from './GameTile';
import { menuFor, packsFor, type MenuItem } from './menuItems';

export const ChooseScreen: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const learner = useGameStore((state) => state.activeLearnerProfile);
  const { playClick } = useGameAudio(useGameStore((state) => state.soundEnabled));
  const [opened, setOpened] = useState<MenuItem | null>(null);

  /** The path's place the child picks a game for, when it came from there. */
  const asked = parsePathSlot(useSearchParams()[0].get('path'));
  const slot = asked !== null && isOpenFree(learner.meta.path?.slots[asked]) ? asked : null;

  const start = (gameId: string) => {
    playClick();
    const url = slot === null ? `/games/${gameIdToSlug(gameId)}` : pathRoundUrl(gameId, slot);
    void navigate(url, { state: FROM_CHOOSE });
  };
  const open = (item: MenuItem) => {
    if (item.packs.length === 1) {
      start(item.id);
      return;
    }
    playClick();
    setOpened(item);
  };

  // Whoever picks for a place of the path is not led to a draft, though a round of one counts there too.
  const drafts = slot === null && (
    <Drafts
      onPlay={(gameId) => {
        playClick();
        void navigate(`/games/${gameIdToSlug(gameId)}?${DRAFT_PARAM}`, { state: FROM_CHOOSE });
      }}
    />
  );

  const { own, rest, fresh } = menuFor(learner.meta.stats.gamesByType ?? {});
  const tiles = (items: readonly MenuItem[], areOwn: boolean) =>
    items.map((item) => (
      <li key={item.id}>
        <GameTile item={item} own={areOwn} fresh={fresh.has(item)} onClick={() => open(item)} />
      </li>
    ));

  return (
    <Page title={formatText(slot === null ? t.menu.games : t.path.free)} wide keepsPlace>
      {own.length > 0 && (
        <section aria-labelledby="choose-own" className="mb-6">
          <h2 id="choose-own" className="ui-heading mb-2.5">
            {formatText(t.menu.yourGames)}
          </h2>
          <ul className="grid grid-cols-3 gap-2.5 sm:gap-3.5">{tiles(own, true)}</ul>
        </section>
      )}
      {own.length > 0 && drafts}
      <section aria-labelledby="choose-more" className="mb-6">
        <h2 id="choose-more" className={own.length > 0 ? 'ui-heading mb-2.5' : 'sr-only'}>
          {formatText(own.length > 0 ? t.menu.moreGames : t.home.choose)}
        </h2>
        <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] sm:gap-3.5">
          {tiles(rest, false)}
        </ul>
      </section>
      {own.length === 0 && drafts}

      {opened && (
        <PackPickerModal
          card={opened.config}
          {...packsFor(opened.packs, stageOf(learner))}
          onSelect={(gameId) => {
            setOpened(null);
            start(gameId);
          }}
          onClose={() => setOpened(null)}
        />
      )}
    </Page>
  );
};

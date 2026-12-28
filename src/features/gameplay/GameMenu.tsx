/** The running game's menu, over the game itself: sound, how to play, the level and the ways out. */

import { picturePairsVariant } from '../../games/magpieMemory/variant';
import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FocusTrap } from '../../components/AccessibilityHelpers';
import { Thing } from '../../components/pictures/Thing';
import { SignButton, Switch } from '../../components/shared';
import { gameHasLevels, getMechanicIdForGame } from '../../games/data';
import { menuObject } from '../../games/menuObject';
import { hasEndless } from '../../games/registry';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { stageOf } from '../../learner';
import { bestOf } from '../../meta/records';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { fill } from '../../utils/fill';
import { endlessUrl } from '../../utils/gameSlug';
import { Z_INDEX } from '../../utils/zIndex';
import { gameTitle } from '../menu/gameTitle';

interface GameMenuProps {
  gameType: string;
  level: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onShowDescription: () => void;
  onLevelClick: () => void;
  onReturnToMenu: () => void;
  onClose: () => void;
}

const rowClass =
  'ui-card flex min-h-16 w-full items-center gap-3.5 px-4 py-2 text-left text-xl font-bold';

export const GameMenu: React.FC<GameMenuProps> = ({
  gameType,
  level,
  soundEnabled,
  onToggleSound,
  onShowDescription,
  onLevelClick,
  onReturnToMenu,
  onClose,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const stage = useGameStore((state) => stageOf(state.activeLearnerProfile));
  const mechanicId = getMechanicIdForGame(gameType);
  const variant = useGameStore(
    (state) => state.activeLearnerProfile.mechanicPreference?.[mechanicId]?.variant,
  );
  const setMechanicVariant = useGameStore((state) => state.setMechanicVariant);
  const endless = usePlaySessionStore((state) => state.climb !== null);
  const best = useGameStore((state) => bestOf(state.activeLearnerProfile, 'climb', gameType));
  const navigate = useNavigate();
  /** The other way to play; the round on the stage waits, as one left for home does. */
  const change = () => {
    const { pathSlot, returnToMenu } = usePlaySessionStore.getState();
    returnToMenu();
    void navigate(endlessUrl(gameType, !endless, pathSlot), { replace: true });
  };
  const withWords = picturePairsVariant(variant, stage) === 'emoji_word';

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="ui-veil fixed inset-0 flex overflow-y-auto"
      style={{ zIndex: Z_INDEX.MODALS }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <FocusTrap active className="m-auto w-full max-w-sm">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-menu-title"
          className="flex flex-col gap-2.5 px-4 py-5"
        >
          <div className="flex flex-col items-center text-center">
            <Thing name={menuObject(gameType)} size={104} className="-mb-1 low:hidden" />
            <h2 id="game-menu-title" className="ui-title text-white">
              {formatText(gameTitle(t, gameType))}
            </h2>
          </div>

          <Switch
            label={formatText(t.menu.sound)}
            icon={<Thing name="bell" size={44} />}
            checked={soundEnabled}
            onToggle={onToggleSound}
            className={rowClass}
          />
          <button type="button" onClick={onShowDescription} className={rowClass}>
            <Thing name="magnifier" size={44} />
            {formatText(t.gameScreen.gameDescriptionTitle)}
          </button>
          {hasEndless(gameType) && (
            <button
              type="button"
              data-testid="game-menu-endless"
              onClick={change}
              className={rowClass}
            >
              <Thing name={endless ? menuObject(gameType) : 'flame'} size={44} />
              <span>
                {formatText(endless ? t.endless.usual : t.endless.name)}
                {!endless && (
                  <span className="block text-[15px] font-normal leading-snug text-ink-2">
                    {formatText(best > 0 ? fill(t.endless.best, { count: best }) : t.endless.how)}
                  </span>
                )}
              </span>
            </button>
          )}
          {gameHasLevels(gameType) && !endless && (
            <button
              type="button"
              onClick={onLevelClick}
              aria-label={`${formatText(t.gameScreen.changeLevel)}: ${level}`}
              className={rowClass}
            >
              <Thing name="star-gold" size={44} />
              <span className="flex-1">{formatText(t.game.level)}</span>
              <span className="tabular-nums">{level}</span>
            </button>
          )}
          {mechanicId === 'picture_pairs' && (
            <Switch
              label={formatText(t.gameMenu.pairsWithWords)}
              icon={<Thing name="picture-pairs" size={44} />}
              checked={withWords}
              onToggle={() =>
                setMechanicVariant('picture_pairs', withWords ? 'emoji_only' : 'emoji_word')
              }
              className={rowClass}
            />
          )}

          <div className="ui-sign-row mb-2 mt-4">
            <SignButton sign="home" label={formatText(t.gameMenu.home)} onClick={onReturnToMenu} />
            <SignButton
              sign="play"
              main
              size={100}
              label={formatText(t.gameMenu.playOn)}
              onClick={onClose}
            />
          </div>
          <Link
            to="/parent"
            className="mx-auto flex min-h-11 items-center px-3 text-[17px] font-bold text-white underline underline-offset-4"
          >
            {formatText(t.parent.entry)}
          </Link>
        </div>
      </FocusTrap>
    </div>
  );
};

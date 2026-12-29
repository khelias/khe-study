import React from 'react';
import { useTranslation } from '../../i18n/useTranslation';
import { getGameTips } from '../../hooks/useGameTips';
import { useProfileText } from '../../hooks/useProfileText';
import { AppModal, SignButton } from '../../components/shared';
import { Thing } from '../../components/pictures/Thing';
import { menuObject } from '../../games/menuObject';
import { isGrown } from '../../learner';
import { useGameStore } from '../../stores/gameStore';
import { gameTitle } from '../menu/gameTitle';

interface GameDescriptionModalProps {
  gameType: string;
  onClose: () => void;
}

/** How to play: opens on a game's first round, and from its menu. */
export const GameDescriptionModal: React.FC<GameDescriptionModalProps> = ({
  gameType,
  onClose,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();

  const inGrade2 = useGameStore((state) => isGrown(state.activeLearnerProfile));
  const game = t.games[gameType as keyof typeof t.games] as
    { gameDescription?: string; gameDescriptionGrade2?: string } | undefined;
  const gameDesc = (inGrade2 && game?.gameDescriptionGrade2) || game?.gameDescription;
  const tipsList = getGameTips(t, gameType);

  return (
    <AppModal
      labelledBy="game-description-title"
      onClose={onClose}
      size="md"
      contentClassName="p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <Thing name={menuObject(gameType)} size={92} className="-ml-2 -mt-2" />
        <h2 id="game-description-title" className="ui-heading text-[28px] md:text-[32px]">
          {formatText(gameTitle(t, gameType))}
        </h2>
      </div>
      <p className="mb-4 whitespace-pre-wrap text-[17px] md:text-[20px]">
        {gameDesc ? formatText(gameDesc) : ''}
      </p>
      {tipsList.length > 0 && (
        <>
          <h3 className="ui-label mb-2">{formatText(t.gameScreen.tipsLabel)}</h3>
          <ul className="list-disc pl-5 mb-5 space-y-1 text-[17px] md:text-[20px]">
            {tipsList.map((tip, i) => (
              <li key={i}>{formatText(tip)}</li>
            ))}
          </ul>
        </>
      )}
      <div className="flex justify-center">
        <SignButton sign="play" main size={84} label={formatText(t.path.play)} onClick={onClose} />
      </div>
    </AppModal>
  );
};

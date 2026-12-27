import React, { useCallback, useState } from 'react';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { useGameEngine } from '../../hooks/useGameEngine';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useAnswerHandler } from '../../hooks/useAnswerHandler';
import { useGameTips } from '../../hooks/useGameTips';
import { useRoundFlow } from '../../hooks/useRoundFlow';
import { useGameScreenEffects } from '../../hooks/useGameScreenEffects';
import { useHush } from '../../components/animals/voices';
import { useLeaveGame } from '../routing/useLeaveGame';
import { LevelSelectorModal } from '../modals/LevelSelectorModal';
import { GameDescriptionModal } from './GameDescriptionModal';
import { GameMenu } from './GameMenu';
import { GameScreenView } from './GameScreenView';
import { useGameScreenStores } from './useGameScreenStores';

export const GameScreen: React.FC = () => {
  const leaveGame = useLeaveGame();
  // prettier-ignore
  const {
    getLevelForGame, stars, soundEnabled, toggleSound, setLevel,
    gameType, problem, round, notifications, addNotification,
    removeNotification, startNextRound,
  } = useGameScreenStores();

  // Composite hooks
  const engine = useGameEngine();
  const { generateProblemForGame } = engine;
  const { playClick } = useGameAudio(soundEnabled);
  useHush(soundEnabled);
  const { handleAnswer } = useAnswerHandler(engine);
  const { timeUp } = useRoundFlow();

  const [dialog, setDialog] = useState<'menu' | 'description' | 'level' | null>(null);
  const setShowGameDescription = useCallback(
    (show: boolean) => setDialog(show ? 'description' : null),
    [],
  );
  const hintOpen = usePlaySessionStore((state) => state.hintOpen);
  const paused = dialog !== null || hintOpen;
  const payForHint = usePlaySessionStore((state) => state.payForHint);

  const { handleTipReplay, canReopenTip } = useGameTips(gameType, notifications, addNotification);

  useGameScreenEffects({
    setShowGameDescription,
    generateProblemForGame,
  });

  // Another level starts a new round at it.
  const handleLevelChange = (newLevel: number): void => {
    if (!gameType) return;
    setLevel(gameType, newLevel);
    startNextRound();
    setDialog(null);
  };

  const handleReturnToMenu = (): void => {
    playClick();
    leaveGame();
  };

  if (!gameType) return null;

  const currentLevel = getLevelForGame(gameType);

  const show = (next: typeof dialog) => {
    playClick();
    setDialog(next);
  };

  return (
    <>
      <GameScreenView
        notifications={notifications}
        onNotificationDismiss={removeNotification}
        round={round}
        onMenuClick={() => show('menu')}
        currentLevel={currentLevel}
        gameType={gameType}
        problem={problem}
        soundEnabled={soundEnabled}
        stars={stars}
        spendStars={payForHint}
        onTimeUp={timeUp}
        onAnswer={handleAnswer}
        paused={paused}
        onTipReplay={handleTipReplay}
        canReopenTip={canReopenTip}
      />

      {dialog === 'menu' && (
        <GameMenu
          gameType={gameType}
          level={currentLevel}
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            playClick();
            toggleSound();
          }}
          onShowDescription={() => show('description')}
          onLevelClick={() => show('level')}
          onReturnToMenu={handleReturnToMenu}
          onClose={() => show(null)}
        />
      )}
      {dialog === 'level' && (
        <LevelSelectorModal
          currentLevel={currentLevel}
          gameType={gameType}
          onClose={() => setDialog(null)}
          onLevelChange={handleLevelChange}
        />
      )}
      {dialog === 'description' && (
        <GameDescriptionModal gameType={gameType} onClose={() => show(null)} />
      )}
    </>
  );
};

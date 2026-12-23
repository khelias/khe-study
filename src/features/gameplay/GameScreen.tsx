import React, { useCallback, useState } from 'react';
import { FirstMove } from '../../components/FirstMove';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { useGameEngine } from '../../hooks/useGameEngine';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useAnswerHandler } from '../../hooks/useAnswerHandler';
import { useGameTips } from '../../hooks/useGameTips';
import { useMathSnakeMovement } from '../../hooks/useMathSnakeMovement';
import { useRoundFlow } from '../../hooks/useRoundFlow';
import { useGameScreenEffects } from '../../hooks/useGameScreenEffects';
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
    spendStars, gameType, problem, round, notifications, addNotification,
    removeNotification, startNextRound,
  } = useGameScreenStores();

  // Composite hooks
  const { generateUniqueProblemForGame } = useGameEngine();
  const { playClick } = useGameAudio(soundEnabled);
  const { handleAnswer } = useAnswerHandler();
  const { timeUp } = useRoundFlow();

  const [dialog, setDialog] = useState<'menu' | 'description' | 'level' | null>(null);
  const setShowGameDescription = useCallback(
    (show: boolean) => setDialog(show ? 'description' : null),
    [],
  );
  const hintOpen = usePlaySessionStore((state) => state.hintOpen);
  const paused = dialog !== null || hintOpen;
  const handleMathSnakeMove = useMathSnakeMovement({ paused, onAnswer: handleAnswer });

  const { handleTipReplay, canReopenTip } = useGameTips(gameType, notifications, addNotification);

  useGameScreenEffects({
    setShowGameDescription,
    generateUniqueProblemForGame,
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
        onReturnToMenu={handleReturnToMenu}
        onMenuClick={() => show('menu')}
        currentLevel={currentLevel}
        gameType={gameType}
        problem={problem}
        soundEnabled={soundEnabled}
        stars={stars}
        spendStars={spendStars}
        onTimeUp={timeUp}
        onAnswer={handleAnswer}
        onMove={handleMathSnakeMove}
        paused={paused}
        onTipReplay={handleTipReplay}
        canReopenTip={canReopenTip}
      />

      <FirstMove paused={paused} />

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

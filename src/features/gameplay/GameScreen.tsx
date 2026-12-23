import React, { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameEngine } from '../../hooks/useGameEngine';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useAnswerHandler } from '../../hooks/useAnswerHandler';
import { useGameTips } from '../../hooks/useGameTips';
import { useMathSnakeMovement } from '../../hooks/useMathSnakeMovement';
import { useRoundFlow } from '../../hooks/useRoundFlow';
import { useGameScreenEffects } from '../../hooks/useGameScreenEffects';
import { LevelSelectorModal } from '../modals/LevelSelectorModal';
import { GameDescriptionModal } from './GameDescriptionModal';
import { GameMenu } from './GameMenu';
import { GameScreenView } from './GameScreenView';
import { useGameScreenStores } from './useGameScreenStores';
import './gameScreen.css';

export const GameScreen: React.FC = () => {
  const navigate = useNavigate();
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
  const { failTask, timeUp } = useRoundFlow();

  const [dialog, setDialog] = useState<'menu' | 'description' | 'level' | null>(null);
  const setShowGameDescription = useCallback(
    (show: boolean) => setDialog(show ? 'description' : null),
    [],
  );
  const paused = dialog !== null;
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
    void navigate('/', { replace: true });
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
        onFailure={failTask}
        onTimeUp={timeUp}
        onAnswer={handleAnswer}
        onMove={handleMathSnakeMove}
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

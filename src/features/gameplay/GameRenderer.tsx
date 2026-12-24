import React from 'react';
import { HeldContext } from '../../components/world/held';
import { gameRegistry } from '../../games/registry';
import type { Problem } from '../../types/game';
import { useTranslation } from '../../i18n/useTranslation';
import type { AnswerOptions } from '../../hooks/useAnswerHandler';

// Import registrations to ensure games are registered
import '../../games/registrations';

interface GameRendererProps {
  gameType: string;
  problem: Problem;
  onAnswer: (isCorrect: boolean, options?: AnswerOptions) => void;
  soundEnabled: boolean;
  level?: number;
  /** Passed to Shape Shift for star-based hints (outline / place one piece) */
  stars?: number;
  spendStars?: (count: number) => boolean;
  /** A timed round's clock stopped (the fact drill). */
  onTimeUp?: (won: boolean) => void;
  paused?: boolean;
}

export const GameRenderer: React.FC<GameRendererProps> = ({
  gameType,
  problem,
  onAnswer,
  soundEnabled,
  level,
  stars,
  spendStars,
  onTimeUp,
  paused = false,
}) => {
  const t = useTranslation();

  // Get game from registry
  const gameEntry = gameRegistry.get(gameType);

  if (!gameEntry) {
    return (
      <div className="text-center p-8 text-bad">
        {t.errors.unknownGameType}: "{gameType}"
      </div>
    );
  }

  // Render the game component
  const Component = gameEntry.component;
  return (
    <HeldContext value={paused}>
      <Component
        problem={problem}
        onAnswer={onAnswer}
        soundEnabled={soundEnabled}
        level={level}
        gameType={gameType}
        stars={stars}
        spendStars={spendStars}
        onTimeUp={onTimeUp}
        paused={paused}
      />
    </HeldContext>
  );
};

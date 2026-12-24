import React from 'react';
import { Loader2 } from 'lucide-react';
import { NotificationSystem } from '../../components/NotificationSystem';
import { TipButton } from '../../components/TipButton';
import { GameHeader } from '../../components/GameHeader';
import { StreakLine } from '../../components/StreakLine';
import { GameRenderer } from './GameRenderer';
import { GameStage } from './GameStage';
import { gameRegistry } from '../../games/registry';
import '../../games/registrations';
import type { Problem } from '../../types/game';
import type { AnswerOptions } from '../../hooks/useAnswerHandler';
import type { Notification } from '../../types/notification';
import type { RoundState } from '../../engine/round';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';

interface GameScreenViewProps {
  // Notifications
  notifications: Notification[];
  onNotificationDismiss: (id: string) => void;

  // Header
  round: RoundState | null;
  onMenuClick: () => void;

  // Game area
  currentLevel: number;
  gameType: string;
  problem: Problem | null;
  soundEnabled: boolean;
  stars: number;
  spendStars: (amount: number) => boolean;
  onTimeUp: (won: boolean) => void;
  onAnswer: (isCorrect: boolean, options?: AnswerOptions) => void;
  paused: boolean;

  // Tip
  onTipReplay: () => void;
  canReopenTip: boolean;
}

export const GameScreenView: React.FC<GameScreenViewProps> = ({
  notifications,
  onNotificationDismiss,
  round,
  onMenuClick,
  currentLevel,
  gameType,
  problem,
  soundEnabled,
  stars,
  spendStars,
  onTimeUp,
  onAnswer,
  paused,
  onTipReplay,
  canReopenTip,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const entry = gameRegistry.get(gameType);
  const barOver = entry?.config.barOver === true;
  const ownLamp = entry?.config.ownLamp || (barOver && !!entry?.config.paidHints?.length);
  // A crossing stays mounted from task to task, so it can glide between its marks.
  const problemRenderKey = !problem
    ? undefined
    : entry?.config.crossing
      ? 'crossing'
      : (entry?.renderKey?.(problem) ?? problem.uid);
  const sessionObjective = problem
    ? (entry?.sessionObjective?.(problem, { t, formatText }) ?? null)
    : null;

  const renderer = problem ? (
    <GameRenderer
      key={`${problem.type}-${problemRenderKey}`}
      gameType={gameType}
      problem={problem}
      onAnswer={onAnswer}
      soundEnabled={soundEnabled}
      level={currentLevel}
      stars={stars}
      spendStars={spendStars}
      onTimeUp={onTimeUp}
      paused={paused}
    />
  ) : null;
  return (
    <div
      className={`app-bg flex h-full min-h-0 flex-col ${barOver ? 'relative ' : ''}overflow-hidden overscroll-contain font-sans select-none`}
    >
      <NotificationSystem
        notifications={notifications}
        onDismiss={onNotificationDismiss}
        tipSlot={entry?.config.tipSlot}
      />

      <GameHeader
        stars={stars}
        round={round}
        gameType={gameType}
        sessionObjective={sessionObjective}
        onMenuClick={onMenuClick}
      />

      <GameStage
        paused={paused}
        className={`min-h-0 w-full overflow-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] ${barOver ? 'under-bar absolute inset-0' : 'relative flex-1'}`}
      >
        <StreakLine overPicture={barOver} />
        {!problem ? (
          <Loader2 className="animate-spin mx-auto mt-20 text-muted" size={48} />
        ) : (
          <div key={problemRenderKey} className="absolute inset-0">
            {renderer}
            {/* A game with hints of its own has one lamp, theirs. */}
            {!ownLamp && (
              <div
                data-tip
                className={`absolute right-[calc(0.75rem+env(safe-area-inset-right))] z-10 ${barOver ? 'top-[calc(var(--bar)+0.5rem)]' : 'top-6'}`}
              >
                <TipButton
                  onTip={onTipReplay}
                  soundEnabled={soundEnabled}
                  disabled={!canReopenTip}
                />
              </div>
            )}
          </div>
        )}
      </GameStage>
    </div>
  );
};

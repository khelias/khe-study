/**
 * The stage a game plays on, and what helps a child who is stuck there: the first-move hand, the hand
 * that comes back, and the lamp's call. It holds all of their state, so that none of it draws the game
 * anew.
 */
import React, { useState } from 'react';
import { FirstMove, Nudge } from '../../components/FirstMove';
import { useStillFor } from '../../hooks/useStillFor';
import { usePlaySessionStore } from '../../stores/playSessionStore';

/** Without a touch for so long a child is shown a step, and then the lamp calls. */
const NUDGE_MS = 5000;
const LAMP_MS = 12000;
/** It calls sooner on a task that has gone wrong so many times. */
const MISSES = { most: 2, lampMs: 1500 };

interface GameStageProps {
  paused: boolean;
  className: string;
  children: React.ReactNode;
}

export const GameStage: React.FC<GameStageProps> = ({ paused, className, children }) => {
  const [handShows, setHandShows] = useState(false);
  const plays = usePlaySessionStore((state) => state.round?.status === 'playing');
  const missed = usePlaySessionStore((state) => state.misses >= MISSES.most);
  // A round that lies in one problem starts this anew for each of its tasks.
  const taskSince = usePlaySessionStore((state) => state.problemStartedAt);
  const due = useStillFor(
    { nudge: NUDGE_MS, lamp: missed ? MISSES.lampMs : LAMP_MS },
    plays && !paused && !handShows,
    taskSince,
  );
  return (
    <>
      <div data-stage data-lamp-calls={due.lamp || undefined} className={className}>
        {children}
      </div>
      <FirstMove paused={paused} onShows={setHandShows} />
      {due.nudge && <Nudge />}
    </>
  );
};

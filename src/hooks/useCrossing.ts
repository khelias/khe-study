import { useEffect, useRef } from 'react';
import { playMoment } from '../engine/audio';
import { isTimedRound } from '../engine/round';
import { useGameStore } from '../stores/gameStore';
import { usePlaySessionStore } from '../stores/playSessionStore';

/**
 * How far a raft is over the water: `progress` right answers of the round's `size`, which is 0 in a
 * timed round. Plays the oars when it moves on, not when a new round puts it back.
 */
export function useCrossing(): { progress: number; size: number } {
  const size = usePlaySessionStore((state) =>
    state.round && !isTimedRound(state.round.spec) ? state.round.spec.size : 0,
  );
  const progress = Math.min(
    usePlaySessionStore((state) => state.round?.progress ?? 0),
    size,
  );
  const shown = useRef(progress);
  useEffect(() => {
    if (progress > shown.current) {
      playMoment('raft', useGameStore.getState().soundEnabled, 0.25);
    }
    shown.current = progress;
  }, [progress]);
  return { progress, size };
}

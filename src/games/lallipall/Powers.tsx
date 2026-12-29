/**
 * A draft (`?proov`): friends stand on the track and give him their skill. The child climbs sixty tracks
 * on a map, for up to three stars each, and a cleared level brings a crate.
 */
import React, { useEffect, useState } from 'react';
import { useLeaveGame } from '../../features/routing/useLeaveGame';
import { useGameStore } from '../../stores/gameStore';
import { draftKeyOf } from '../../utils/draft';
import type { OnField } from './act';
import { Back } from './Back';
import {
  afterOf,
  hatOf,
  levelOf,
  normalizeClimb,
  withOpened,
  withMiss,
  withStars,
  type Climb,
} from './climbUp';
import { LadderMap } from './LadderMap';
import { LadderTrack } from './LadderTrack';

/** The first version kept one progress for every learner: whoever comes first takes it. */
const SHARED = 'lallipall_draft';
const readKept = (learner: string): Climb => {
  try {
    return normalizeClimb(
      JSON.parse(localStorage.getItem(draftKeyOf(learner)) ?? localStorage.getItem(SHARED) ?? ''),
    );
  } catch {
    return normalizeClimb(null);
  }
};

interface PowersProps extends OnField {
  /** The field is there; the map does not wait for it. */
  isReady: boolean;
  /** The map lies over the field, which rests meanwhile. */
  isOnMap: boolean;
  onMap: (is: boolean) => void;
}

export const Powers: React.FC<PowersProps> = ({ isReady, isOnMap, onMap, ...field }) => {
  const onQuit = useLeaveGame();
  const learner = useGameStore((state) => state.activeLearnerId);
  const [climb, setClimb] = useState(() => readKept(learner));
  useEffect(() => {
    try {
      localStorage.setItem(draftKeyOf(learner), JSON.stringify(climb));
      localStorage.removeItem(SHARED);
    } catch {
      // Without room for it the draft is played from the start the next time.
    }
  }, [climb, learner]);
  const go = (at: number) => {
    setClimb((old) => ({ ...old, at }));
    onMap(false);
  };
  if (isOnMap)
    return <LadderMap climb={climb} soundEnabled={field.soundEnabled} onGo={go} onQuit={onQuit} />;
  // Until the field is there, or there again, the way back is.
  if (!isReady)
    return (
      <div className="lalli-top">
        <Back onClick={() => onMap(true)} />
      </div>
    );
  return (
    <LadderTrack
      key={climb.at}
      {...field}
      hat={hatOf(climb)}
      climb={climb}
      onWon={(stars) => setClimb((old) => withStars(old, stars))}
      onMissed={() => setClimb(withMiss)}
      onOpen={() => setClimb((old) => withOpened(old, levelOf(old.at)))}
      onOn={() => go(afterOf(climb) ?? climb.at)}
      onMap={() => onMap(true)}
    />
  );
};

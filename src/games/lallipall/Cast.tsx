/** Who is thrown: Lallipall and the friends who have come, once there is one. */
import React from 'react';
import { playSound } from '../../engine/audio';
import type { Flyer } from '../../engine/lallipall';
import { useTranslation } from '../../i18n/useTranslation';
import type { OnField } from './act';
import { hintOn } from './friends';
import type { Track } from './tracks';

interface CastProps extends Pick<OnField, 'fieldRef' | 'soundEnabled' | 'flyers' | 'portraits'> {
  track: Track;
  who: Flyer;
  /** The last throw took no crate down. */
  wasted: boolean;
  onPick: (who: Flyer) => void;
}

export const Cast: React.FC<CastProps> = ({
  fieldRef,
  soundEnabled,
  flyers,
  portraits,
  track,
  who,
  wasted,
  onPick,
}) => {
  const text = useTranslation().games.lallipall.friends;
  // Only the friend flies on the track that brings one.
  if (flyers.length < 2 || track.brings) return null;
  const hinted = hintOn(track, who, wasted);
  return (
    <div role="group" aria-label={text.whom} className="lalli-cast">
      {flyers.map((one) => (
        <button
          key={one}
          type="button"
          aria-pressed={one === who}
          aria-label={text.names[one]}
          data-friend={one}
          className={one === hinted ? 'lalli-hinted' : ''}
          onClick={({ currentTarget }) => {
            // The next key aims and throws, and does not press this again.
            currentTarget.blur();
            playSound('tap', soundEnabled);
            fieldRef.current?.cast(one);
            onPick(one);
          }}
        >
          {portraits[one] && <img src={portraits[one]} alt="" draggable={false} />}
        </button>
      ))}
    </div>
  );
};

/** The tracks there are, with a golden crate on each that has been cleared with as few throws as it asks. */
import React from 'react';
import { Lock } from 'lucide-react';
import { cellOf, stripOf } from '../../engine/alive';
import { animalBox, animalUrl } from '../../components/animals/pictures';
import { playSound } from '../../engine/audio';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { fill } from '../../utils/fill';
import { Back } from './Back';
import { FRIEND_TRACKS, PLAYABLE } from './friends';
import type { Portraits } from './act';
import { CrateIcon } from './Counter';
import { openOf, PLACES, tracksIn, type Beast, type Track } from './tracks';

interface TrackPageProps {
  portraits: Portraits;
  soundEnabled: boolean;
  onPick: (track: string) => void;
  onQuit: () => void;
}

export const TrackPage: React.FC<TrackPageProps> = ({
  portraits,
  soundEnabled,
  onPick,
  onQuit,
}) => {
  const text = useTranslation().games.lallipall;
  const cleared = useGameStore((state) => state.activeLearnerProfile.ball.cleared);
  const golden = useGameStore((state) => state.activeLearnerProfile.golden);
  const open = openOf(cleared);
  return (
    <div className="lalli-page" data-testid="lalli-tracks">
      <header className="flex items-center gap-3">
        <Back onClick={onQuit} />
        <h2 className="ui-title min-w-0 flex-1">{text.tracks}</h2>
        <p className="ui-pill shrink-0 gap-2 text-lg">
          <CrateIcon size={24} golden />
          <span className="sr-only">{text.goldenCrates}</span>
          {golden.length} / {PLAYABLE.length}
        </p>
      </header>
      {PLACES.map((place) => (
        <section key={place} aria-label={text.places[place]}>
          <h3 className="ui-heading mb-2">{text.places[place]}</h3>
          <ul className={`lalli-tiles lalli-in-${place}`}>
            {tracksIn(place).map((track, i) => (
              <li key={track.id}>
                <Tile
                  track={track}
                  number={i + 1}
                  open={open.has(track.id)}
                  golden={golden.includes(track.id)}
                  onPick={() => {
                    playSound('tap', soundEnabled);
                    onPick(track.id);
                  }}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section aria-label={text.friends.title}>
        <h3 className="ui-heading mb-2">{text.friends.title}</h3>
        <ul className="lalli-tiles">
          {FRIEND_TRACKS.map((track, i) => (
            <li key={track.id} className={`lalli-in-${track.place}`}>
              <Tile
                track={track}
                number={i + 1}
                open={open.has(track.id)}
                golden={golden.includes(track.id)}
                friend={track.brings && portraits[track.brings]}
                onPick={() => {
                  playSound('tap', soundEnabled);
                  onPick(track.id);
                }}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

/**
 * An animal standing still, so large at most: the first picture of the grid it moves by, without the
 * long shadow on its right, so that it stands in the middle.
 */
const stillOf = (beast: Beast, size: number): React.CSSProperties => {
  const [left = 0, , width = 1, height = 1] = animalBox(beast);
  const { across, down } = cellOf(stripOf(animalBox(beast)), 0);
  const own = Math.min(width, Math.max(-left * 2, height * 0.62));
  const scale = size / Math.max(own, height);
  return {
    width: own * scale,
    height: height * scale,
    backgroundImage: `url(${animalUrl(beast)})`,
    backgroundSize: `${width * across * scale}px ${height * down * scale}px`,
  };
};

const Tile: React.FC<{
  track: Track;
  number: number;
  open: boolean;
  golden: boolean;
  friend?: string;
  onPick: () => void;
}> = ({ track: { id, beasts }, number, open, golden, friend, onPick }) => {
  const text = useTranslation().games.lallipall;
  const state = golden ? text.tile.golden : open ? text.tile.cleared : text.tile.locked;
  return (
    <button
      type="button"
      data-track={id}
      disabled={!open}
      aria-label={fill(state, { count: number })}
      className={`lalli-tile ${golden ? 'lalli-is-golden' : ''}`}
      onClick={onPick}
    >
      <b aria-hidden>{number}</b>
      {open ? (
        <>
          {friend ? (
            <img className="lalli-tile-friend" src={friend} alt="" draggable={false} />
          ) : (
            <span className="lalli-tile-beasts" aria-hidden>
              {beasts.map(({ beast }) => (
                <span key={beast} style={stillOf(beast, beasts.length === 1 ? 62 : 44)} />
              ))}
            </span>
          )}
          <span className="lalli-tile-crate" aria-hidden>
            <CrateIcon size={golden ? 28 : 22} golden={golden} />
          </span>
        </>
      ) : (
        <Lock size={22} strokeWidth={3} aria-hidden />
      )}
    </button>
  );
};

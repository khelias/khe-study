/**
 * The river with the camps on it: the full ones can be looked at, the child's own is where the raft
 * lies, and the rest are still in the mist. After a full camp the raft sails on here, once.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LEGS, mapLayer, STOPS, type MapPoint } from '../../components/camp/pictures';
import { SCENE } from '../../components/scenes/fit';
import { Scene } from '../../components/scenes/Scene';
import { BackLink, SignButton, Way } from '../../components/shared';
import { Drawn } from '../../components/world/Drawn';
import { Sticker } from '../../components/stickers/Sticker';
import { playMoment } from '../../engine/audio';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { CAMP_PLACES, isFull, sailsTo } from '../../meta/camps';
import { useGameStore } from '../../stores/gameStore';

const SAIL_MS = 4200;
/** For less motion the raft is there at once, a moment after the map shows. */
const CALM_MS = 700;

/** Where the raft lies at a camp. */
const landing = (index: number): MapPoint => LEGS[index]?.[0] ?? LEGS[index - 1]!.slice(-1)[0]!;
/** How the raft, drawn at the first landing, stands at a point of the river. */
const at = ({ x, y, size }: MapPoint): string => {
  const first = landing(0);
  return `translate(${x - first.x}px, ${y - first.y}px) scale(${size})`;
};

export const MapScreen: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const camps = useGameStore((state) => state.activeLearnerProfile.camps);
  const sailOn = useGameStore((state) => state.sailOn);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const { playClick } = useGameAudio(soundEnabled);
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  const raft = useRef<HTMLImageElement>(null);
  const [soundAtStart] = useState(soundEnabled);
  const sailing = sailsTo(camps) !== null;

  useEffect(() => {
    if (!sailing) return;
    const leg = LEGS[camps.at] ?? [];
    const trip = calm
      ? undefined
      : raft.current?.animate?.(
          leg.map((point) => ({ transform: at(point) })),
          { duration: SAIL_MS, easing: 'ease-in-out', fill: 'forwards' },
        );
    if (!calm) playMoment('raft', soundAtStart);
    const lands = setTimeout(
      () => {
        sailOn();
        playMoment('star', soundAtStart);
      },
      calm ? CALM_MS : SAIL_MS,
    );
    return () => {
      clearTimeout(lands);
      trip?.cancel();
    };
  }, [sailing, camps.at, calm, sailOn, soundAtStart]);

  const seen = camps.at + (sailing ? 1 : 0);
  const ahead = STOPS[seen + 1];
  const { url, box } = mapLayer('raft');
  const first = landing(0);
  const own = STOPS[camps.at]!;

  return (
    <div className="relative h-full overflow-hidden" data-testid="map" data-sailing={sailing}>
      <Scene name="map">
        {CAMP_PLACES.map((place) => {
          if (!isFull(camps, place)) return null;
          const full = mapLayer(place);
          return <Drawn key={place} url={full.url} style={full.box} />;
        })}
        {/* Over the places the raft has not been to. */}
        <div
          aria-hidden
          data-testid="map-mist"
          className="map-mist"
          style={{
            transform: `translateY(${ahead ? ahead.y + 45 - SCENE.height : -SCENE.height}px)`,
          }}
        />
        <img
          ref={raft}
          src={url}
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none select-none"
          style={{
            ...box,
            transform: at(landing(camps.at)),
            transformOrigin: `${first.x - box.left}px ${first.y - box.top}px`,
          }}
        />
        {CAMP_PLACES.map((place, index) => {
          const { x, y, size } = STOPS[index]!;
          if (!isFull(camps, place) || (index === camps.at && !sailing)) return null;
          return (
            <Link
              key={place}
              to={`/map/${place}`}
              onClick={playClick}
              data-testid={`map-${place}`}
              aria-label={formatText(t.camp.look.replace('{camp}', t.camp.places[place]))}
              className="absolute flex items-end justify-center"
              style={{
                left: x - 85 * size,
                top: y - 130 * size,
                width: 170 * size,
                height: 215 * size,
              }}
            >
              <span className="origin-bottom whitespace-nowrap rounded-full bg-surface px-3 text-[15px] font-bold leading-7 low:scale-150">
                {formatText(t.camp.places[place])}
              </span>
            </Link>
          );
        })}
        {!sailing && (
          <div
            className="absolute low:scale-125"
            style={{ left: own.x - 38, top: own.y + 38 * own.size }}
          >
            <SignButton
              sign="play"
              main
              size={76}
              onClick={() => {
                playClick();
                void navigate('/');
              }}
              label={formatText(t.camp.toCamp)}
              className="ui-sign-calls"
            />
          </div>
        )}
      </Scene>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-start justify-between pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-4 pt-[max(0.875rem,env(safe-area-inset-top))]">
        <BackLink label={t.gameScreen.returnToMenu} />
        <h1 className="sr-only">{formatText(t.camp.map)}</h1>
        <div className="home-ways ml-2">
          <Way to="/album" label={formatText(t.album.title)} onGo={playClick}>
            <Sticker id="hedgehog" size={50} />
          </Way>
        </div>
      </div>
    </div>
  );
};

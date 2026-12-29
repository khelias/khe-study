/**
 * The raft's journey from a full camp to the next place, once for each: the full camps stand by the
 * river, and what is still ahead lies in the mist. Opened with nowhere to sail, it leads home.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LEGS, mapLayer, STOPS, type MapPoint } from '../../components/camp/pictures';
import { SCENE } from '../../components/scenes/fit';
import { Scene } from '../../components/scenes/Scene';
import { SignButton } from '../../components/shared';
import { Lallipall } from '../../components/lallipall/Lallipall';
import { Drawn } from '../../components/world/Drawn';
import { playMoment } from '../../engine/audio';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { CAMP_PLACES, isFull, placeOf, sailsTo } from '../../meta/camps';
import { useGameStore } from '../../stores/gameStore';

const SAIL_MS = 4200;
/** For less motion the raft is there at once, a moment after the map shows. */
const CALM_MS = 700;

/** Where the raft lies at a camp. */
const landing = (index: number): MapPoint => LEGS[index]?.[0] ?? LEGS[index - 1]!.slice(-1)[0]!;
/** It is drawn as wide as the river, which bends. */
const RAFT_SIZE = 0.78;
/** How the raft, drawn at the first landing, stands at a point of the river. */
const at = ({ x, y, size }: MapPoint): string => {
  const first = landing(0);
  return `translate(${x - first.x}px, ${y - first.y}px) scale(${size * RAFT_SIZE})`;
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
  const raft = useRef<HTMLDivElement>(null);
  const [soundAtStart] = useState(soundEnabled);
  const sailing = sailsTo(camps) !== null;
  const [setsOut] = useState(sailing);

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

  const place = placeOf(camps);
  const seen = camps.at + (sailing ? 1 : 0);
  const ahead = STOPS[seen + 1];
  const { url, box } = mapLayer('raft');
  const first = landing(0);

  if (!setsOut) return <Navigate to="/" replace />;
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
        <div
          ref={raft}
          className="pointer-events-none absolute select-none"
          style={{
            ...box,
            transform: at(landing(camps.at)),
            transformOrigin: `${first.x - box.left}px ${first.y - box.top}px`,
          }}
        >
          <img src={url} alt="" draggable={false} className="h-full w-full max-w-none" />
          <Lallipall x={box.width * 0.52} y={box.height * 0.64} size={0.42} />
        </div>
      </Scene>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between px-4 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))] text-center">
        <h1 aria-live="polite" className="ui-title ui-title-cut">
          {formatText(place === 'summer' || sailing ? t.camp.sailing : t.camp.arrived[place])}
        </h1>
        {!sailing && (
          <SignButton
            sign="play"
            main
            size={104}
            onClick={() => {
              playClick();
              void navigate('/');
            }}
            label={formatText(t.camp.toCamp)}
            className="ui-sign-calls pointer-events-auto"
          />
        )}
      </div>
    </div>
  );
};

/** A full camp from the album, to look at. */
import React from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { useHush } from '../../components/animals/voices';
import { Camp } from '../../components/camp/Camp';
import { wideOf } from '../../components/camp/sites';
import { Scene } from '../../components/scenes/Scene';
import { BackLink } from '../../components/shared';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { CAMP_PLACES, isFull } from '../../meta/camps';
import { useGameStore } from '../../stores/gameStore';
import { touchCamp } from '../menu/touchCamp';

export const CampScreen: React.FC = () => {
  const params = useParams<{ place: string }>();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const camps = useGameStore((state) => state.activeLearnerProfile.camps);
  const guests = useGameStore((state) => state.activeLearnerProfile.guests);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  useHush(soundEnabled);
  const place = CAMP_PLACES.find((one) => one === params.place);
  if (!place || !isFull(camps, place)) return <Navigate to="/album" replace />;
  return (
    <div className="relative h-full overflow-hidden">
      <Scene name={place} clear wide={wideOf(camps, guests, place)}>
        <Camp
          camps={camps}
          place={place}
          guests={guests}
          onTouch={(who) => touchCamp(who, soundEnabled)}
        />
      </Scene>
      <div className="absolute left-0 top-0 flex items-center gap-3 pl-[max(1rem,env(safe-area-inset-left))] pt-[max(0.875rem,env(safe-area-inset-top))]">
        <BackLink to="/album" label={formatText(t.common.back)} />
        <h1 className="ui-heading ui-title-cut">{formatText(t.camp.places[place])}</h1>
      </div>
    </div>
  );
};

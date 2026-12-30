/** What a child who is new here sees: the camp, Lallipall and one button, which throws him (ADR 0009 point 3). */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserRound } from 'lucide-react';
import { Camp } from '../../components/camp/Camp';
import logoUrl from '../../components/lallipall/logo.svg';
import { FIRST_STAND } from '../../components/scenes/fit';
import { Scene } from '../../components/scenes/Scene';
import { Sign } from '../../components/shared';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { campNow } from '../../meta/guests';
import { useGameStore } from '../../stores/gameStore';
import { firstThrowUrl } from '../../utils/gameSlug';
import { LearnerDialog } from './LearnerDialog';
import { touchCamp } from './touchCamp';

export const FirstStart: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const camps = useGameStore((state) => state.activeLearnerProfile.camps);
  const guests = useGameStore((state) => state.activeLearnerProfile.guests);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const { playClick } = useGameAudio(soundEnabled);
  const wide = useMediaQuery('(min-height: 521px) and (min-aspect-ratio: 6 / 5)');
  const low = useMediaQuery('(max-height: 520px) and (orientation: landscape)');
  const { x, middle } = FIRST_STAND[low ? 'low' : wide ? 'wide' : 'upright'];
  const [asksWho, setAsksWho] = useState(false);
  const place = campNow(camps, guests);
  return (
    <div className="first-start relative h-full overflow-hidden" data-testid="first-start">
      <Scene name={place} clear middle={middle}>
        <Camp
          camps={camps}
          place={place}
          guests={guests}
          him={{ x, y: 590, size: 2, mood: 'glad' }}
          onTouch={(who) => touchCamp(who, soundEnabled)}
        />
      </Scene>
      <h1 className="start-logo">
        <img src={logoUrl} alt={t.menu.title} />
      </h1>
      <button
        type="button"
        data-testid="learner-chip"
        aria-label={formatText(t.home.whoPlays)}
        onClick={() => {
          playClick();
          setAsksWho(true);
        }}
        className="ui-icon-btn start-who"
      >
        <UserRound size={24} strokeWidth={2.6} aria-hidden />
      </button>
      <button
        type="button"
        data-testid="start-play"
        onClick={() => {
          playClick();
          void navigate(firstThrowUrl());
        }}
        className="ui-sign ui-sign-main ui-sign-calls start-play"
      >
        <Sign name="play" size={34} />
        {formatText(t.path.play)}
      </button>
      {asksWho && <LearnerDialog onClose={() => setAsksWho(false)} />}
    </div>
  );
};

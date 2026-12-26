/**
 * Home: the child's own camp, and under it a panel with what to do next (ADR 0009 point 3): three games,
 * played in any order, that bring something new for the camp, and then three new ones.
 */
import React, { useEffect, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../stores/gameStore';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { playMoment } from '../../engine/audio';
import { hopAndCall } from '../../games/lallipall/sounds';
import { campOffer, isBare, placeOf, sailsTo, type CampThing } from '../../meta/camps';
import { nextSlot } from '../../meta/path';
import { Camp } from '../../components/camp/Camp';
import { HIS_PLACE } from '../../components/camp/pictures';
import logoUrl from '../../components/lallipall/logo.svg';
import { Scene } from '../../components/scenes/Scene';
import { useHeight } from '../../components/scenes/useHeight';
import { Thing } from '../../components/pictures/Thing';
import { pathRoundUrl } from '../../utils/gameSlug';
import { ShopModal } from '../modals/ShopModal';
import { focusTopic } from './focusTopic';
import { learnerName, setLine } from './gameTitle';
import { CampFull, NextGames, Pick, StageQuestion } from './HomePanel';
import { LearnerDialog } from './LearnerDialog';

/** A picked thing and who comes with it have the screen for themselves this long. */
const ARRIVES_MS = 2000;

/** Between the panel and the camp, and under a panel that floats. */
const PANEL_GAP = 16;

/** On a phone the panel is the whole width of the screen's foot. */
const PHONE = '(max-width: 639px)';

/** What was just picked, among what, and by whom. */
interface Fresh {
  picked: CampThing;
  offer: readonly CampThing[];
  /** The picks owed when it was asked. */
  owed: number;
  by: string;
}

/** Whose school was asked since the app was opened: closed without an answer, the question waits for the next start. */
let askedOf: ReadonlySet<string> = new Set();
const rememberAsked = (learnerId: string) => (askedOf = new Set([...askedOf, learnerId]));

export const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const { path, focus, stars } = useGameStore((state) => state.activeLearnerProfile.meta);
  const camps = useGameStore((state) => state.activeLearnerProfile.camps);
  const name = useGameStore((state) => state.activeLearnerProfile.displayName);
  const learnerId = useGameStore((state) => state.activeLearnerId);
  const ensurePath = useGameStore((state) => state.ensurePath);
  const pickCampThing = useGameStore((state) => state.pickCampThing);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const { playClick } = useGameAudio(soundEnabled);
  const [open, setOpen] = useState<'shop' | 'learner' | null>(null);
  const stageless = useGameStore((state) => state.activeLearnerProfile.schoolStage === undefined);
  const [stageAsked, setStageAsked] = useState(askedOf);
  const [arriving, setFresh] = useState<Fresh | null>(null);

  useEffect(() => {
    ensurePath();
  }, [ensurePath, learnerId]);

  const fresh = arriving?.by === learnerId ? arriving : null;

  useEffect(() => {
    if (arriving === null) return;
    const settled = setTimeout(() => setFresh(null), ARRIVES_MS);
    return () => clearTimeout(settled);
  }, [arriving]);

  const [panel, panelHeight] = useHeight();
  const sheet = useMediaQuery(PHONE);

  const place = placeOf(camps);
  const offer = campOffer(camps, learnerId);
  // While the thing drops into the camp the question stays, so the panel keeps its height.
  const asked = fresh ?? { offer, owed: camps.owed };
  const sailTo = sailsTo(camps);
  const asksStage = stageless && !stageAsked.has(learnerId);
  const play = (slot: number, gameId: string) => {
    playClick();
    void navigate(pathRoundUrl(gameId, slot));
  };
  const sail = () => {
    playClick();
    void navigate('/map');
  };
  const show = (what: 'shop' | 'learner') => {
    playClick();
    setOpen(what);
  };
  const pick = (thing: CampThing) => {
    if (!pickCampThing(thing)) return;
    playMoment('star', soundEnabled, 0.25);
    setFresh({ picked: thing, offer, owed: camps.owed, by: learnerId });
  };

  const pill =
    'flex h-12 min-w-0 items-center gap-1.5 rounded-full bg-surface px-4 text-lg max-[479px]:px-3 max-[359px]:px-2 max-[359px]:text-sm font-bold tabular-nums';
  const below = panelHeight + (sheet ? 0 : PANEL_GAP);
  const line = 'w-fit rounded-full bg-surface px-4 py-1.5 font-bold leading-snug';

  return (
    <div className="relative h-full overflow-hidden">
      <Scene
        name={place}
        below={below}
        sheet={sheet}
        over={(at) => {
          // What the panel says is said by him.
          const { left, top } = at(HIS_PLACE.x, HIS_PLACE.y - 40);
          return (
            <span
              className="home-says"
              style={
                { '--x': `${left}px`, '--y': `${top}px`, '--below': `${below}px` } as CSSProperties
              }
            />
          );
        }}
      >
        <Camp
          camps={camps}
          place={place}
          fresh={fresh?.picked ?? null}
          onTouchHim={() => hopAndCall(soundEnabled)}
        />
      </Scene>

      <div className="pointer-events-none absolute inset-x-0 top-0 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.875rem,env(safe-area-inset-top))] lg:px-6 low:right-[300px] [&>*]:pointer-events-auto">
        <div data-home-bar className="flex items-center justify-between gap-3">
          <h1 className="home-name">
            <img src={logoUrl} alt={t.menu.title} />
          </h1>
          <div className="flex min-w-0 gap-2">
            <button
              type="button"
              onClick={() => show('shop')}
              aria-label={t.shop.starsBadge.replace('{value}', String(stars))}
              className={`${pill} shrink-0`}
            >
              <Thing name="star-gold" size={30} className="-my-1 -ml-1.5" />
              {stars}
            </button>
            <button
              type="button"
              data-testid="learner-chip"
              onClick={() => show('learner')}
              className={pill}
            >
              <span className="truncate">{learnerName(t, name)}</span>
            </button>
          </div>
        </div>
        {focus && (
          <p data-testid="path-focus" className={`${line} mt-2`}>
            {formatText(t.path.focusLine.replace('{topic}', focusTopic(t, focus)))}
          </p>
        )}
      </div>

      <div ref={panel} data-testid="home-panel" className="home-panel">
        {asksStage ? (
          <StageQuestion
            greets={isBare(camps)}
            onClose={() => setStageAsked(rememberAsked(learnerId))}
          />
        ) : asked.offer.length > 0 ? (
          // A new question each time, so the focus comes to it again.
          <Pick
            key={asked.owed}
            place={place}
            offer={asked.offer}
            picked={fresh?.picked}
            onPick={pick}
          />
        ) : sailTo ? (
          <CampFull to={sailTo} onSail={sail} onGo={playClick} />
        ) : (
          path && (
            <NextGames
              path={path}
              next={nextSlot(path)}
              line={formatText(setLine(t, path, camps))}
              welcome={isBare(camps) ? formatText(t.path.brings.camp) : null}
              onPlay={play}
              onGo={playClick}
            />
          )
        )}
      </div>

      {open === 'shop' && <ShopModal onClose={() => setOpen(null)} />}
      {open === 'learner' && <LearnerDialog onClose={() => setOpen(null)} />}
    </div>
  );
};

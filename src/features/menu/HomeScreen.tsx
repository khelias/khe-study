/**
 * Home: the child's own camp with the next three games under it, and the ways to everything else
 * (ADR 0009). The games are played in any order, and the big button takes them from the first. When the
 * three are done the child picks something for the camp, and three new ones are there.
 */
import React, { useEffect, useState } from 'react';
import { LayoutGrid, Map } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../stores/gameStore';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { playMoment } from '../../engine/audio';
import { campOffer, placeOf, sailsTo, type CampThing } from '../../meta/camps';
import { nextSlot } from '../../meta/path';
import { Camp } from '../../components/camp/Camp';
import { Scene } from '../../components/scenes/Scene';
import { useHeight } from '../../components/scenes/useHeight';
import { SignButton, Way } from '../../components/shared';
import { Thing } from '../../components/pictures/Thing';
import { pathRoundUrl } from '../../utils/gameSlug';
import { Z_INDEX } from '../../utils/zIndex';
import { ShopModal } from '../modals/ShopModal';
import { StageDialog } from './StageDialog';
import { focusTopic } from './focusTopic';
import { learnerName, playLabel } from './gameTitle';
import { LearnerDialog } from './LearnerDialog';
import { PathTray } from './PathTray';
import { PickSheet } from './PickSheet';

/** A picked thing and who comes with it have the screen for themselves this long. */
const ARRIVES_MS = 2000;

/** Under the buttons, and between the games and the camp. */
const FOOT_MARGIN = 14;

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
  const [fresh, setFresh] = useState<CampThing | null>(null);

  useEffect(() => {
    ensurePath();
  }, [ensurePath, learnerId]);

  useEffect(() => {
    if (fresh === null) return;
    const settled = setTimeout(() => setFresh(null), ARRIVES_MS);
    return () => clearTimeout(settled);
  }, [fresh]);

  // The camp stands clear of the games and the buttons, which are larger on a tablet.
  const [foot, footHeight] = useHeight();

  const place = placeOf(camps);
  const offer = campOffer(camps, learnerId);
  const sails = sailsTo(camps) !== null;
  const next = path ? nextSlot(path) : null;
  const asksStage = stageless && !stageAsked.has(learnerId);
  const picks = !open && !asksStage && fresh === null && offer.length > 0;
  const play = (slot: number, gameId: string) => {
    playClick();
    void navigate(pathRoundUrl(gameId, slot));
  };
  const sail = () => {
    playClick();
    void navigate('/map');
  };
  const upNext = path && next !== null ? path.slots[next]!.gameId : null;
  const main = sails
    ? { label: t.camp.sail, go: sail }
    : upNext && { label: playLabel(t, upNext), go: () => play(next!, upNext) };
  const show = (what: 'shop' | 'learner') => {
    playClick();
    setOpen(what);
  };
  const pick = (thing: CampThing) => {
    if (!pickCampThing(thing)) return;
    playMoment('star', soundEnabled, 0.25);
    setFresh(thing);
  };

  const pill =
    'flex h-12 min-w-0 items-center gap-1.5 rounded-full bg-surface px-4 text-lg max-[359px]:px-2.5 font-bold tabular-nums';
  const line = 'w-fit rounded-full bg-surface px-4 py-1.5 font-bold leading-snug';

  return (
    <div className="relative h-full overflow-hidden">
      <Scene name={place} below={footHeight + FOOT_MARGIN}>
        <Camp camps={camps} place={place} fresh={fresh} />
      </Scene>

      <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.875rem,env(safe-area-inset-top))] lg:px-6 [&>*>*]:pointer-events-auto">
        <div>
          <div data-home-bar className="flex items-center justify-between gap-3">
            <h1 className="home-name ui-title ui-title-cut flex shrink-0 items-center">
              <Thing name="acorn" size={104} />
              {t.menu.title}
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
                // Over the sheet too: what one child has to pick must not keep another from its own camp.
                style={picks ? { position: 'relative', zIndex: Z_INDEX.MODALS + 1 } : undefined}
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

        <div
          ref={foot}
          className={`home-ways mx-auto flex w-full max-w-sm flex-col items-center gap-3.5 md:max-w-md low:mx-0 low:w-[300px] low:self-end ${picks ? 'invisible' : ''}`}
        >
          {sails ? (
            <p data-testid="camp-full" className={`${line} text-xl`}>
              {formatText(t.camp.full)}
            </p>
          ) : (
            path && (
              <PathTray path={path} next={next} title={formatText(t.path.title)} onPlay={play} />
            )
          )}
          <div className="flex w-full items-end justify-between">
            <Way to="/choose" label={formatText(t.home.choose)} onGo={playClick}>
              <LayoutGrid size={32} fill="currentColor" strokeWidth={1} aria-hidden />
            </Way>
            {main && (
              <SignButton
                sign="play"
                main
                size={116}
                onClick={main.go}
                label={formatText(main.label)}
                className="ui-sign-calls"
              />
            )}
            <Way to="/map" label={formatText(t.camp.map)} onGo={playClick}>
              <Map size={34} strokeWidth={2.4} aria-hidden />
            </Way>
          </div>
        </div>
      </div>

      {open === 'shop' && <ShopModal onClose={() => setOpen(null)} />}
      {open === 'learner' && <LearnerDialog onClose={() => setOpen(null)} />}
      {!open && asksStage && (
        <StageDialog onClose={() => setStageAsked(rememberAsked(learnerId))} />
      )}
      {picks && <PickSheet place={place} offer={offer} onPick={pick} />}
    </div>
  );
};

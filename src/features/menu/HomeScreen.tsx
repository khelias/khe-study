/**
 * Home: the child's own camp, and under it a panel with what to do next (ADR 0009 point 3): three games,
 * played in any order, that bring something new for the camp, and then three new ones.
 */
import React, { useEffect, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { Music } from 'lucide-react';
import { useGameStore } from '../../stores/gameStore';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useLater } from '../../hooks/useTimed';
import { useSongPlayer } from '../../hooks/useSongPlayer';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { callOut, hushCall, useHush, useVoices } from '../../components/animals/voices';
import { playMoment } from '../../engine/audio';
import { singersOf } from '../../engine/song';
import {
  CAMP_ANIMALS,
  campOffer,
  CAMPS,
  isBare,
  sailsTo,
  type CampPlace,
  type CampThing,
} from '../../meta/camps';
import { campNow, guestOffer, guestsIn, type Guest } from '../../meta/guests';
import { nextSlot } from '../../meta/path';
import { isNewHere } from '../../meta/newHere';
import { lacksWebgl } from '../../utils/webgl';
import { Animal } from '../../components/animals/Animal';
import { animalBox, animalUrl, eatingUrl, waysOf } from '../../components/animals/pictures';
import { Camp } from '../../components/camp/Camp';
import { cardUrl, HIS_PLACE, LIVING, thingLayers, thingUrls } from '../../components/camp/pictures';
import { usePictures } from '../../components/world/pictureSet';
import logoUrl from '../../components/lallipall/logo.svg';
import { Scene } from '../../components/scenes/Scene';
import { useHeight } from '../../components/scenes/useHeight';
import { Thing } from '../../components/pictures/Thing';
import { chooseUrl, pathRoundUrl } from '../../utils/gameSlug';
import { ShopModal } from '../modals/ShopModal';
import { focusTopic } from './focusTopic';
import { learnerName, setLine } from './gameTitle';
import { CampFull, NextGames, Pick, type Offered } from './HomePanel';
import { FirstStart } from './FirstStart';
import { hasPassedStart } from '../../stores/passedStart';
import { StageQuestion } from './StageQuestion';
import { LearnerDialog } from './LearnerDialog';
import { touchCamp } from './touchCamp';
import { useFeeding } from '../../components/camp/useFeeding';
import { foodDrawing } from '../../games/ownForest/pictures';
import { dinersIn, lyingFor, type Diner } from '../../meta/food';
import { fill } from '../../utils/fill';
import { siteOf, STANDS, wideOf } from '../../components/camp/sites';
import { residentsOf } from '../../components/camp/residents';
import { WaitingBasket } from '../../components/camp/Basket';
import { Feast } from './Feast';
import { useFeast } from './useFeast';

/** A picked thing and who comes with it have the screen for themselves this long. */
const ARRIVES_MS = 2300;

/** So long the picked thing is looked at before who comes with it. */
const LOOKS_MS = 950;

/** The singers come before the first note. */
const CHOIR_COMES_MS = 700;

/** Between the panel and the camp, and under a panel that floats. */
const PANEL_GAP = 16;

/** On a phone the panel is the whole width of the screen's foot. */
const PHONE = '(max-width: 639px)';

/** What was just picked, among what, and by whom. */
interface Fresh {
  picked: CampThing | Guest;
  title: string;
  offer: readonly Offered<CampThing | Guest>[];
  /** The camp it came to, which stays on the screen meanwhile. */
  place: CampPlace;
  /** The picks owed when it was asked. */
  owed: number;
  by: string;
}

/** Whose school was asked since the app was opened: closed without an answer, the question waits for the next start. */
let askedOf: ReadonlySet<string> = new Set();
const rememberAsked = (learnerId: string) => (askedOf = new Set([...askedOf, learnerId]));

/** How the hand that shows feeding is noted among the moves already shown. */
const FED = 'camp-food';

/** The basket before Lallipall's place, on his left. */
const BASKET_WAITS = { x: 175, y: 636 };

/** A child who is new here throws first, where the device can draw it. */
export const HomeScreen: React.FC = () => {
  const learnerId = useGameStore((state) => state.activeLearnerId);
  const isNew = useGameStore((state) => isNewHere(state.activeLearnerProfile));
  const ensurePath = useGameStore((state) => state.ensurePath);
  useEffect(() => {
    ensurePath();
    // Another tab may have finished the path. Not at once, since its end screen still shows that one.
    const onShown = () => {
      if (!document.hidden) ensurePath();
    };
    document.addEventListener('visibilitychange', onShown);
    return () => document.removeEventListener('visibilitychange', onShown);
  }, [ensurePath, learnerId]);
  return isNew && !hasPassedStart(learnerId) && !lacksWebgl() ? <FirstStart /> : <CampHome />;
};

const CampHome: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const { path, focus, stars, movesShown } = useGameStore(
    (state) => state.activeLearnerProfile.meta,
  );
  const camps = useGameStore((state) => state.activeLearnerProfile.camps);
  const guests = useGameStore((state) => state.activeLearnerProfile.guests);
  const song = useGameStore(({ activeLearnerProfile: { songs } }) => songs[songs.length - 1]);
  const name = useGameStore((state) => state.activeLearnerProfile.displayName);
  const learnerId = useGameStore((state) => state.activeLearnerId);
  const pickCampThing = useGameStore((state) => state.pickCampThing);
  const askGuest = useGameStore((state) => state.askGuest);
  const stored = useGameStore((state) => state.activeLearnerProfile.food);
  const eatFood = useGameStore((state) => state.eatFood);
  const noteMoveShown = useGameStore((state) => state.noteMoveShown);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const { playClick } = useGameAudio(soundEnabled);
  const [open, setOpen] = useState<'shop' | 'learner' | null>(null);
  const stageless = useGameStore((state) => state.activeLearnerProfile.schoolStage === undefined);
  const [stageAsked, setStageAsked] = useState(askedOf);
  const [arriving, setFresh] = useState<Fresh | null>(null);

  const fresh = arriving?.by === learnerId ? arriving : null;

  // First to the picked thing, and then to who comes with it.
  const [look, setLook] = useState<number | null>(null);
  const later = useLater();

  useEffect(() => {
    if (arriving === null) return;
    const settled = setTimeout(() => setFresh(null), ARRIVES_MS);
    return () => clearTimeout(settled);
  }, [arriving]);

  const [panel, panelHeight] = useHeight();
  const sheet = useMediaQuery(PHONE);

  const { playing, play: sing, stop } = useSongPlayer(soundEnabled);
  // Another child has another song.
  const singing = playing?.song === song ? playing : null;
  usePictures(song ? singersOf(song).map(animalUrl) : []);

  const place = fresh?.place ?? campNow(camps, guests);
  /** Who comes with the next thing. */
  const newcomer = CAMP_ANIMALS[camps.things[place].length];
  const comes = newcomer && LIVING[newcomer].name;
  const things = campOffer(camps, learnerId).map((thing): Offered<CampThing | Guest> => ({
    id: thing,
    take: () => pickCampThing(thing),
    name: t.camp.things[thing],
    urls: [...thingUrls(place, thing), ...(comes ? waysOf(comes) : [])],
    picture: (
      <img
        src={cardUrl(place, thing)}
        alt=""
        draggable={false}
        className="max-h-24 squat:max-h-16"
      />
    ),
  }));
  const offer =
    things.length > 0
      ? things
      : guestOffer(camps, guests, learnerId).map((guest): Offered<CampThing | Guest> => ({
          id: guest,
          take: () => askGuest(guest),
          name: t.camp.guests[guest],
          urls: waysOf(guest),
          picture: <GuestPicture name={guest} />,
        }));
  const callerOf = (id: CampThing | Guest) => (things.length > 0 ? comes : id) ?? '';
  useVoices(offer.map(({ id }) => callerOf(id)));
  useHush(soundEnabled);
  const title =
    things.length === 0
      ? t.camp.invite
      : things.some(({ id }) => id === CAMPS[place].big)
        ? t.camp.pickLast
        : t.camp.pick;
  const owed = camps.owed + guests.owed;
  // While what was picked comes to the camp the question stays, so the panel keeps its height.
  const asked = fresh ?? { title, offer, owed };
  const sailTo = sailsTo(camps);
  const asksStage = stageless && !stageAsked.has(learnerId);

  const diners = dinersIn(camps, guests, place);
  const food = lyingFor(stored, diners);
  const residents = residentsOf(camps, guests, place, t.camp);
  const oneOf = (who?: Diner) => residents.find((one) => one.who === who);
  // One may still be eating when the child has put the basket away and begins the song.
  const heard = soundEnabled && !singing;
  const feeding = useFeeding(learnerId, heard, eatFood, (who) => {
    // One without a voice only hops.
    callOut(oneOf(who)?.voice ?? '', heard);
  });
  // What waits for an answer goes first, and nobody eats while the choir sings.
  const may =
    !asksStage && asked.offer.length === 0 && !sailTo && !singing && open === null && !!path;
  const feast = useFeast(learnerId, food, diners, may, feeding, () => noteMoveShown(FED));
  const { ask, missed } = feast;
  const { said, visit } = feeding;
  usePictures(food.map((one) => foodDrawing(one, 'summer').url));
  const first = !movesShown.includes(FED);
  const asking = oneOf(ask?.who);
  const nextOne = oneOf(feast.next?.who);
  const feastLine = () => {
    const say = t.camp.food;
    if (feast.full) return feast.fed.length === 1 ? say.full_one : say.full_other;
    if (visit) return say.eats;
    if (!asking) return '';
    if (missed && said) {
      const food = t.games.own_forest.foods[said.food];
      return fill(say[said.answer], { who: asking.label, food });
    }
    return fill(say.asks, { who: asking.label.toLowerCase() });
  };
  const says = feastLine();

  const play = (slot: number, gameId: string) => {
    playClick();
    void navigate(pathRoundUrl(gameId, slot));
  };
  const choose = (slot: number) => {
    playClick();
    void navigate(chooseUrl(slot));
  };
  const sail = () => {
    playClick();
    void navigate('/map');
  };
  const show = (what: 'shop' | 'learner') => {
    playClick();
    setOpen(what);
  };
  const pick = ({ id, take }: Offered<CampThing | Guest>) => {
    if (!take()) return;
    playMoment('star', soundEnabled, 0.25);
    if (!singing) callOut(callerOf(id), soundEnabled);
    setFresh({ picked: id, title, offer, owed, place, by: learnerId });
    const { spots } = siteOf(place);
    if (things.length === 0) {
      setLook(STANDS[guestsIn(guests, place).length]?.x ?? null);
      return;
    }
    const [part] = thingLayers(place, id as CampThing).parts;
    setLook(part ? part.box.left + part.box.width / 2 : null);
    if (newcomer) later(() => setLook(spots[newcomer].x), LOOKS_MS);
  };

  const pill =
    'flex h-12 min-w-0 items-center gap-1.5 rounded-full bg-surface px-4 text-lg max-[479px]:px-3 max-[359px]:px-2 max-[359px]:text-sm font-bold tabular-nums';
  // Nothing until the panel is measured, so that the camp does not glide to its first place.
  const below = sheet || panelHeight === 0 ? panelHeight : panelHeight + PANEL_GAP;
  const line = 'w-fit rounded-full bg-surface px-4 py-1.5 font-bold leading-snug';

  return (
    <div className="relative h-full overflow-hidden" data-home-asks={feast.on || undefined}>
      <Scene
        name={place}
        below={below}
        sheet={sheet}
        wide={wideOf(camps, guests, place)}
        look={look}
        // The one who asks, or eats, is seen from nearer.
        close={(feast.on && oneOf(visit?.who)) || asking || null}
        over={(at) => {
          // What the panel says is said by him.
          const { left, top } = at(HIS_PLACE.x, HIS_PLACE.y - 40);
          return feast.on ? null : (
            <span
              className="home-says"
              style={
                {
                  '--x': `${left}px`,
                  '--y': `${top}px`,
                  '--below': `${below}px`,
                } as CSSProperties
              }
            />
          );
        }}
      >
        <Camp
          camps={camps}
          place={place}
          guests={guests}
          fresh={fresh?.picked ?? null}
          singing={singing}
          onTouch={(who) => touchCamp(who, soundEnabled)}
          feeding={feeding}
          asks={ask && { ...ask, shown: first || missed }}
          cheers={feast.full ? 'full' : null}
          beside={
            may &&
            !feast.on &&
            food.length > 0 && (
              <WaitingBasket
                food={food}
                {...BASKET_WAITS}
                label={t.camp.food.basket}
                onTouch={() => {
                  playClick();
                  feast.open();
                }}
              />
            )
          }
        />
      </Scene>

      <div
        inert={feast.on}
        className="home-top pointer-events-none absolute inset-x-0 top-0 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.875rem,env(safe-area-inset-top))] lg:px-6 low:right-[300px] [&>*]:pointer-events-auto"
      >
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
        {/* Up here it covers nobody in the camp, also when all its guests have come. */}
        {song && (
          <button
            type="button"
            data-testid="my-song"
            aria-label={formatText(singing ? t.songs.stop : t.songs.mine)}
            onClick={() => {
              hushCall();
              if (singing) stop();
              else sing(song, CHOIR_COMES_MS);
            }}
            className="ui-btn mt-2 min-h-12 whitespace-nowrap px-4 text-[17px] max-[359px]:min-h-11 max-[359px]:px-3 max-[359px]:text-[15px]"
          >
            <Music size={24} strokeWidth={2.5} aria-hidden />
            {formatText(t.songs.mine)}
          </button>
        )}
      </div>

      <div
        ref={panel}
        data-testid="home-panel"
        className={`home-panel ${feast.on ? 'home-panel-feast' : feast.over ? 'home-panel-back' : ''}`}
      >
        {feast.on ? (
          <p key={says} role="status" className="ui-heading feast-line">
            {formatText(says)}
          </p>
        ) : asksStage ? (
          <StageQuestion key={learnerId} onClose={() => setStageAsked(rememberAsked(learnerId))} />
        ) : asked.offer.length > 0 ? (
          // A new question each time, so the focus comes to it again.
          <Pick
            key={asked.owed}
            title={asked.title}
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
              line={formatText(setLine(t, path, camps, guests))}
              welcome={isBare(camps) ? formatText(t.path.brings.camp) : null}
              onPlay={play}
              onChoose={choose}
              onGo={playClick}
            />
          )
        )}
      </div>

      {feast.on && (
        <Feast
          food={food}
          ask={ask}
          voice={asking?.voice ?? ''}
          picture={nextOne ? eatingUrl(nextOne.name) : ''}
          busy={visit !== null}
          missed={missed}
          first={first}
          onGive={feast.give}
          onClose={() => {
            playClick();
            feast.putAway();
          }}
        />
      )}
      {open === 'shop' && <ShopModal onClose={() => setOpen(null)} />}
      {open === 'learner' && <LearnerDialog onClose={() => setOpen(null)} />}
    </div>
  );
};

/** A guest on its card, as large as the things on theirs. */
const GuestPicture: React.FC<{ name: Guest }> = ({ name }) => {
  const [, up = -1] = animalBox(name);
  const size = Math.min(0.95, 90 / -up);
  return (
    <span className="relative block h-24 w-20 squat:h-16 squat:[zoom:0.67]">
      <Animal name={name} x={36} y={92} size={size} />
    </span>
  );
};

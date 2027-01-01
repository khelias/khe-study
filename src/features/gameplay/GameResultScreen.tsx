/**
 * The round's end, one screen for every game (ADR 0005 point 1): the far shore with the game's thing
 * on its stump, what the round brought (stars, a place on the path, a level, achievements), and the next round.
 */

import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore, type RaceMet } from '../../stores/playSessionStore';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { useGameAudio } from '../../hooks/useGameAudio';
import { playMoment } from '../../engine/audio';
import { roundLevelLine, ROUNDS_PER_LEVEL } from '../../engine/progression';
import { isTimedRound, ROUND_LIVES } from '../../engine/round';
import { MOST_BEADS } from '../../engine/snakeMeadow';
import { gameHasLevels, getMechanicIdForGame } from '../../games/data';
import { menuObject } from '../../games/menuObject';
import { hasEndless } from '../../games/registry';
import { isGrown, STAGE, stageOf } from '../../learner';
import { SignButton } from '../../components/shared';
import { Animal } from '../../components/animals/Animal';
import { Lallipall } from '../../components/lallipall/Lallipall';
import { Thing } from '../../components/pictures/Thing';
import { HIS_ARRIVAL, PLACES } from '../../components/scenes/fit';
import { Scene, Standing } from '../../components/scenes/Scene';
import { useHeight } from '../../components/scenes/useHeight';
import { AchievementSticker } from '../../components/stickers/Sticker';
import { FULL_CAMPS_STARS } from '../../meta/camps';
import { nextAfterRound } from '../../meta/path';
import { bestOf, type ShownRecord } from '../../meta/records';
import { fill } from '../../utils/fill';
import { chooseUrl, endlessUrl, pathRoundUrl } from '../../utils/gameSlug';
import { setLine } from '../menu/gameTitle';
import { PathTray } from '../menu/PathTray';
import { useLeaveGame } from '../routing/useLeaveGame';
import { inPlaceOfPage } from '../routing/windowSteps';
import { WaitingBasket } from '../../components/camp/Basket';
import { dinersIn, lyingFor } from '../../meta/food';
import { campNow } from '../../meta/guests';

/** Before the stump, beside Lallipall. */
const BASKET_ARRIVES = { x: 189, y: 552 };

/** The delay of `.level-up-moment` in index.css, so the tone and the pop land together. */
const LEVEL_UP_DELAY_S = 0.5;

const cardClass =
  'ui-card flex min-h-16 items-center gap-3 px-4 py-2 text-lg font-bold leading-snug';

export const GameResultScreen: React.FC = () => {
  const navigate = useNavigate();
  const leaveGame = useLeaveGame();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const gameType = usePlaySessionStore((state) => state.gameType);
  const round = usePlaySessionStore((state) => state.round);
  const result = usePlaySessionStore((state) => state.roundResult);
  const startNextRound = usePlaySessionStore((state) => state.startNextRound);
  const met = usePlaySessionStore((state) => state.race);
  const endless = usePlaySessionStore((state) => state.climb !== null);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const recordGameStart = useGameStore((state) => state.recordGameStart);
  const path = useGameStore((state) => state.activeLearnerProfile.meta.path);
  const camps = useGameStore((state) => state.activeLearnerProfile.camps);
  const guests = useGameStore((state) => state.activeLearnerProfile.guests);
  const stored = useGameStore((state) => state.activeLearnerProfile.food);
  const variant = useGameStore((state) =>
    gameType
      ? state.activeLearnerProfile.mechanicPreference[getMechanicIdForGame(gameType)]?.variant
      : undefined,
  );
  const stage = useGameStore((state) => stageOf(state.activeLearnerProfile));
  const grown = useGameStore((state) => isGrown(state.activeLearnerProfile));
  const pathSlot = usePlaySessionStore((state) => state.pathSlot);
  const { playClick } = useGameAudio(soundEnabled);

  // The screen rises with its tune; a new level's strings, once it has settled, take the tune's place.
  // Keyed on the result alone: turning the sound on here must not replay it.
  useEffect(() => {
    if (!result) return;
    const { soundEnabled: sound } = useGameStore.getState();
    if (result.leveledUp) playMoment('levelUp', sound, LEVEL_UP_DELAY_S);
    else playMoment('roundEnd', sound);
  }, [result]);

  const [panelRef, below] = useHeight();

  if (!result || !gameType || !round) return null;

  const reached = round.status === 'reached';
  const isTimed = isTimedRound(round.spec);
  /** An endless game always ends well. */
  const well = reached || endless;
  const race = isTimed ? met : null;
  const pathDone = !!result.path?.brings;

  const title = endless
    ? t.endless.over
    : pathDone
      ? t.path.done
      : reached
        ? t.roundEnd.reachedTitle
        : isTimed
          ? t.game.raceOver
          : t.roundEnd.lostTitle;
  const line = roundLevelLine(result.level, result);
  const levelLine =
    line.kind === 'leveledUp'
      ? t.roundEnd.levelUp.replace('{level}', String(line.level))
      : line.kind === 'passed'
        ? t.roundEnd.levelPassed
        : (line.roundsLeft === 1 ? t.roundEnd.roundsToLevel_one : t.roundEnd.roundsToLevel_other)
            .replace('{count}', String(line.roundsLeft))
            .replace('{level}', String(line.nextLevel));

  // What the level just reached brings, else what the next one with something new will.
  const allNews: Record<string, Record<number, string> | undefined> = t.news;
  const newPlay =
    allNews[`${gameType}:${variant}`] ??
    (stage === STAGE.kindergarten ? allNews[`${gameType}:kindergarten`] : undefined) ??
    allNews[gameType] ??
    allNews[getMechanicIdForGame(gameType)] ??
    {};
  const allNumbers: Record<string, Record<number, string> | undefined> = t.numberNews;
  const news: Record<number, string | undefined> = {
    ...newPlay,
    ...(grown && allNews[`${gameType}:grade2`]),
  };
  for (const [level, numbers] of Object.entries(allNumbers[gameType] ?? {}))
    news[+level] = [news[+level], numbers].filter(Boolean).join(', ');
  const brought = line.kind === 'leveledUp' ? news[line.level] : undefined;
  const ahead = Object.keys(news)
    .map(Number)
    .find((level) => level > result.highestLevel);
  const newsLine = brought
    ? t.roundEnd.brings.replace('{news}', brought)
    : ahead !== undefined && line.kind !== 'passed'
      ? t.roundEnd.ahead.replace('{level}', String(ahead)).replace('{news}', news[ahead]!)
      : null;

  const after = nextAfterRound({
    path,
    pathSlot,
    reached,
    filled: result.path !== null,
    pathDone,
  });
  const nextLabel =
    after.kind === 'home'
      ? t.camp.toCamp
      : after.kind === 'slot'
        ? t.path.nextRound
        : after.kind === 'choose'
          ? t.path.free
          : reached
            ? t.roundEnd.nextRound
            : t.roundEnd.again;

  const playRound = (slot: number | null) => {
    recordGameStart(gameType);
    startNextRound(slot);
  };

  const handleNextRound = () => {
    playClick();
    if (after.kind === 'home') {
      inPlaceOfPage(() => void navigate('/', { replace: true }));
    } else if (after.kind === 'slot') {
      // GameRoute starts the round, the same game included.
      inPlaceOfPage(() => void navigate(pathRoundUrl(after.gameId, after.slot), { replace: true }));
    } else if (after.kind === 'choose') {
      inPlaceOfPage(() => void navigate(chooseUrl(after.slot), { replace: true }));
    } else {
      playRound(after.pathSlot);
    }
  };

  // A round lost where the child's school stage or a quick climb took it: the way down is right here.
  const easier = !endless && !reached && !isTimed && result.level > 1 ? result.level - 1 : null;
  const handleEasier = (level: number) => {
    playClick();
    useGameStore.getState().setLevel(gameType, level);
    playRound(pathSlot);
  };

  const handleAgain = () => {
    playClick();
    playRound(null);
  };

  const handleEndless = () => {
    playClick();
    // Begun for the free place, it fills that one, unless this round has.
    inPlaceOfPage(
      () =>
        void navigate(endlessUrl(gameType, true, result.path ? null : pathSlot), { replace: true }),
    );
  };

  /** What waits at home for the animals of the camp. */
  const food = well ? lyingFor(stored, dinersIn(camps, guests, campNow(camps, guests))) : [];

  const handleMenu = () => {
    playClick();
    leaveGame();
  };

  return (
    <div data-stage="end" data-testid="round-end" className="fixed inset-0 z-50 animate-in fade-in">
      <Scene name="arrival" below={below}>
        {PLACES.arrival[0] && (
          <Standing place={PLACES.arrival[0]} thing={menuObject(gameType)} size={150} />
        )}
        {food.length > 0 && <WaitingBasket food={food} {...BASKET_ARRIVES} />}
        <Lallipall {...HIS_ARRIVAL} arrives={well} mood={well ? 'glad' : 'sorry'} />
      </Scene>
      <div className="round-end-rise absolute inset-0 mx-auto flex h-full w-full max-w-md flex-col px-4 low:max-w-none low:pl-0 low:pr-[max(1rem,env(safe-area-inset-right))]">
        <div className="flex shrink-0 flex-col items-center pt-[max(1.25rem,env(safe-area-inset-top))] text-center low:absolute low:left-0 low:right-[300px]">
          <h2 className="ui-title ui-title-cut">{formatText(title)}</h2>
          {!endless && !round.spec.goesOn && (
            <RoundStars won={reached ? Math.max(1, isTimed ? ROUND_LIVES : round.lives) : 0} />
          )}
          {result.starsEarned > 0 && (
            <span className="sr-only">
              {formatText(
                (result.starsEarned === 1
                  ? t.roundEnd.starsEarned_one
                  : t.roundEnd.starsEarned_other
                ).replace('{count}', String(result.starsEarned)),
              )}
            </span>
          )}
        </div>

        <div
          ref={panelRef}
          className="mt-auto flex min-h-0 flex-col pt-3 low:ml-auto low:w-[284px]"
        >
          <div className="flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain [&>*]:shrink-0">
            {result.path && path && (
              <div
                data-testid="path-progress"
                className="ui-card flex flex-col items-center gap-1 py-2 text-center"
              >
                <PathTray
                  path={path}
                  title={formatText(
                    t.path.progress.replace(
                      '{count}',
                      String(path.slots.filter((slot) => slot.done).length),
                    ),
                  )}
                />
                <p className="px-4 pb-1 text-lg font-bold leading-snug">
                  {formatText(
                    result.path.brings
                      ? fill(t.path[result.path.brings], { count: FULL_CAMPS_STARS })
                      : setLine(t, path, camps, guests),
                  )}
                </p>
              </div>
            )}
            {endless && <ClimbCard thing={menuObject(gameType)} />}
            {result.record && <RecordCard record={result.record} thing={menuObject(gameType)} />}
            {reached && gameHasLevels(gameType) && (
              <div data-testid="round-end-level" className="ui-card px-4 py-3">
                {line.kind === 'toNext' ? (
                  <>
                    <LevelWay reached={result.roundsReached} next={line.nextLevel} />
                    <p className="sr-only">{formatText(levelLine)}</p>
                  </>
                ) : (
                  <p
                    className={`flex items-center gap-3 font-bold leading-snug ${line.kind === 'leveledUp' ? 'level-up-moment text-xl' : 'text-lg'}`}
                  >
                    <Thing name="star-gold" size={line.kind === 'leveledUp' ? 56 : 40} />
                    {formatText(levelLine)}
                  </p>
                )}
                {newsLine && (
                  <p data-testid="round-end-news" className="mt-1.5 text-[17px] leading-snug">
                    {formatText(newsLine)}
                  </p>
                )}
              </div>
            )}
            {race && <RaceCard race={race} won={reached} />}
            {result.achievements.map((achievement) => (
              <p key={achievement.id} data-testid="round-end-achievement" className={cardClass}>
                <AchievementSticker icon={achievement.icon} size={52} />
                <span>
                  {formatText(achievement.title)}
                  <span className="block text-[15px] font-normal text-ink-2">
                    {formatText(t.roundEnd.newAchievement)}
                  </span>
                </span>
              </p>
            ))}
          </div>

          {easier !== null && (
            <button
              type="button"
              data-testid="round-end-easier"
              onClick={() => handleEasier(easier)}
              className="ui-btn mt-2 shrink-0"
            >
              {formatText(t.roundEnd.easier.replace('{level}', String(easier)))}
            </button>
          )}
          {!endless && hasEndless(gameType) && (
            <button
              type="button"
              data-testid="round-end-endless"
              onClick={handleEndless}
              className="ui-btn mt-2 shrink-0"
            >
              {formatText(t.endless.name)}
            </button>
          )}
          <div className="ui-sign-row shrink-0 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-5">
            <SignButton sign="home" label={formatText(t.gameMenu.home)} onClick={handleMenu} />
            <SignButton
              sign={reached || after.kind !== 'again' ? 'play' : 'again'}
              main
              size={104}
              label={formatText(nextLabel)}
              onClick={handleNextRound}
              className="ui-sign-calls"
            />
            {/* Else the main button already plays this game. */}
            {after.kind !== 'again' && (
              <SignButton sign="again" label={formatText(t.roundEnd.again)} onClick={handleAgain} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/** Three stars, as many of them golden as the round was good. */
const RoundStars: React.FC<{ won: number }> = ({ won }) => (
  <p
    data-testid="round-stars"
    data-won={won}
    aria-hidden
    className="mt-3 flex items-end justify-center"
  >
    {[92, 124, 92].map((size, i) => (
      <span
        key={i}
        className={`round-star -mx-1 ${i === 1 ? '-mb-1' : 'mb-2'}`}
        style={{ animationDelay: `${0.25 + i * 0.22}s` }}
      >
        <Thing
          name="star-gold"
          size={size}
          className={i < won ? '' : 'opacity-45 brightness-150 grayscale'}
        />
      </span>
    ))}
  </p>
);

/** The child's own best: as large as it is when this round broke it, else in a line. */
const RecordCard: React.FC<{ record: ShownRecord; thing: string }> = ({ record, thing }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const { kind, value, before, broken } = record;
  const text = t.roundEnd.record[kind];
  const count = (line: string, of: number) => formatText(fill(line, { count: of }));
  // A snake that cannot grow any longer leaves nothing to break.
  const full = 'full' in text && value >= MOST_BEADS ? text.full : null;
  const said = full ?? (broken ? text.broken : count(text.is, value));
  return (
    <div data-testid="round-end-record" data-broken={broken} className={cardClass}>
      <Thing name={thing} size={broken ? 56 : 40} className="shrink-0" />
      <p className={`min-w-0 flex-1 ${broken ? 'text-xl' : ''}`}>
        {formatText(said)}
        {broken && before !== null && (
          <span className="block text-[17px] font-normal">{count(text.before, before)}</span>
        )}
      </p>
      {broken && (
        <p className="shrink-0 text-center">
          <span className="font-display block text-[44px] font-normal leading-none">{value}</span>
          {'unit' in text && (
            <span className="block text-[15px] font-normal leading-tight">
              {formatText(text.unit)}
            </span>
          )}
        </p>
      )}
    </div>
  );
};

/** What an endless game brought, beside the child's own best. */
const ClimbCard: React.FC<{ thing: string }> = ({ thing }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const climb = usePlaySessionStore((state) => state.climb);
  const gameType = usePlaySessionStore((state) => state.gameType ?? '');
  const before = usePlaySessionStore((state) => state.best?.before ?? 0);
  // Another game may have made more while this one was left.
  const best = useGameStore((state) => bestOf(state.activeLearnerProfile, 'climb', gameType));
  if (!climb) return null;
  const { points, right } = climb;
  const broken = points > before && points >= best;
  const lines = [
    fill(t.endless.right, { count: right }),
    ...(!broken && best > 0 ? [fill(t.endless.best, { count: best })] : []),
  ];
  return (
    <div data-testid="round-end-climb" data-broken={broken} className={cardClass}>
      <Thing name={thing} size={56} className="shrink-0" />
      <p className="min-w-0 flex-1 text-xl">
        {formatText(broken ? t.endless.broken : t.endless.got)}
        {lines.map((line) => (
          <span key={line} className="block text-[17px] font-normal">
            {formatText(line)}
          </span>
        ))}
      </p>
      <p className="font-display shrink-0 text-[44px] font-normal leading-none">{points}</p>
    </div>
  );
};

/** Whom the child ran against, and who comes next. */
const RaceCard: React.FC<{ race: RaceMet; won: boolean }> = ({ race: { rival, next }, won }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const { rivals, lost } = t.gameScreen.factDrill;
  const same = next.animal === rival.animal;
  const ahead = won && same ? t.roundEnd.raceFaster : t.roundEnd.raceNext;
  return (
    <p data-testid="round-end-race" className={cardClass}>
      <span aria-hidden className="relative h-16 w-20 shrink-0">
        <Animal name={`${next.animal}-right`} x={30} y={56} size={0.75} />
      </span>
      <span>
        {!won && (
          <span className="block">{formatText(lost.replace('{rival}', rivals[rival.animal]))}</span>
        )}
        {formatText(
          !won && same ? t.roundEnd.raceLost : ahead.replace('{rival}', rivals[next.animal]),
        )}
      </span>
    </p>
  );
};

/** How far the next level is: a part for each round it takes, and its number at the end. */
const LevelWay: React.FC<{ reached: number; next: number }> = ({ reached, next }) => (
  <span aria-hidden data-testid="level-way" data-reached={reached} className="flex items-center">
    {Array.from({ length: ROUNDS_PER_LEVEL }, (_, i) => (
      <span key={i} className="mr-1.5 h-4 flex-1 overflow-hidden rounded-full bg-rule">
        {i < reached && (
          <span
            className={`block h-full rounded-full bg-study ${i === reached - 1 ? 'level-way-grows' : ''}`}
          />
        )}
      </span>
    ))}
    <span className="font-display grid size-11 shrink-0 place-items-center rounded-full bg-sun text-2xl leading-none text-ink">
      {next}
    </span>
  </span>
);

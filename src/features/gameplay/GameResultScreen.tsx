/**
 * The round's end, one screen for every game (ADR 0005 point 1): the far shore with the game's thing
 * on its stump, what the round brought (stars, a sticker, a level, achievements), and the next round.
 */

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore, type RaceMet } from '../../stores/playSessionStore';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { useGameAudio } from '../../hooks/useGameAudio';
import { playMoment } from '../../engine/audio';
import { roundLevelLine } from '../../engine/progression';
import { isTimedRound, ROUND_LIVES, roundAccuracy } from '../../engine/round';
import { getMechanicIdForGame } from '../../games/data';
import { menuObject } from '../../games/menuObject';
import { SnakeSessionSummary } from './SnakeSessionSummary';
import { SignButton } from '../../components/shared';
import { Animal } from '../../components/animals/Animal';
import { Flame } from '../../components/pictures/Picture';
import { Thing } from '../../components/pictures/Thing';
import { PLACES } from '../../components/scenes/fit';
import { Scene, Standing } from '../../components/scenes/Scene';
import { AchievementSticker, Sticker } from '../../components/stickers/Sticker';
import { nextAfterRound } from '../../meta/path';
import { pathRoundUrl } from '../../utils/gameSlug';
import { stickerName, streakText } from '../menu/gameTitle';
import { useLeaveGame } from '../routing/useLeaveGame';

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
  const bestStreak = usePlaySessionStore((state) => state.bestStreak);
  const startNextRound = usePlaySessionStore((state) => state.startNextRound);
  const snakeSessionStats = usePlaySessionStore((state) => state.snakeSessionStats);
  const met = usePlaySessionStore((state) => state.race);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const recordGameStart = useGameStore((state) => state.recordGameStart);
  const todayPath = useGameStore((state) => state.activeLearnerProfile.meta.path);
  const variant = useGameStore((state) =>
    gameType
      ? state.activeLearnerProfile.mechanicPreference[getMechanicIdForGame(gameType)]?.variant
      : undefined,
  );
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

  const panelRef = useRef<HTMLDivElement>(null);
  const [below, setBelow] = useState(0);
  useLayoutEffect(() => setBelow(panelRef.current?.offsetHeight ?? 0), [result]);

  if (!result || !gameType || !round) return null;

  const reached = round.status === 'reached';
  const isTimed = isTimedRound(round.spec);
  const race = isTimed ? met : null;
  const dayDone = result.path !== null && result.path.dayStreak !== null;

  const title = dayDone
    ? t.path.dayDone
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
    allNews[gameType] ??
    allNews[getMechanicIdForGame(gameType)] ??
    {};
  const allNumbers: Record<string, Record<number, string> | undefined> = t.numberNews;
  const news: Record<number, string | undefined> = { ...newPlay };
  for (const [level, numbers] of Object.entries(allNumbers[gameType] ?? {}))
    news[+level] = [newPlay[+level], numbers].filter(Boolean).join(', ');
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
    path: todayPath,
    pathSlot,
    reached,
    filled: result.path !== null,
    dayDone,
  });
  const nextLabel =
    after.kind === 'album'
      ? t.path.showAlbum
      : after.kind === 'slot'
        ? t.path.nextRound.replace('{n}', String(after.slot + 1))
        : reached
          ? t.roundEnd.nextRound
          : t.roundEnd.again;

  const playRound = (slot: number | null) => {
    recordGameStart(gameType);
    startNextRound(slot);
  };

  const handleNextRound = () => {
    playClick();
    if (after.kind === 'album') {
      void navigate('/album', { replace: true });
    } else if (after.kind === 'slot') {
      // GameRoute starts the round, the same game included.
      void navigate(pathRoundUrl(after.gameId, after.slot), { replace: true });
    } else {
      playRound(after.pathSlot);
    }
  };

  // A round lost where the child's school stage or a quick climb took it: the way down is right here.
  const easier = !reached && !isTimed && result.level > 1 ? result.level - 1 : null;
  const handleEasier = (level: number) => {
    playClick();
    useGameStore.getState().setLevel(gameType, level);
    playRound(pathSlot);
  };

  const handleAgain = () => {
    playClick();
    playRound(null);
  };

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
      </Scene>
      <div className="round-end-rise absolute inset-0 mx-auto flex h-full w-full max-w-md flex-col px-4 low:max-w-none low:pl-0 low:pr-[max(1rem,env(safe-area-inset-right))]">
        <div className="flex shrink-0 flex-col items-center pt-[max(1.25rem,env(safe-area-inset-top))] text-center low:absolute low:left-0 low:right-[300px]">
          <h2 className="ui-title ui-title-cut">{formatText(title)}</h2>
          <RoundStars won={reached ? Math.max(1, isTimed ? ROUND_LIVES : round.lives) : 0} />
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
            {dayDone && todayPath && (
              <div className="ui-card flex flex-col items-center gap-2 px-4 py-4 text-center">
                <div data-testid="path-day-stickers" className="flex items-center gap-3">
                  {todayPath.slots.map((slot, i) => (
                    <span key={i} className="rounded-full bg-sunken p-1">
                      <Sticker id={slot.stickerId} size={68} tilt={[-5, 4, -3][i]} />
                    </span>
                  ))}
                </div>
                {result.path?.dayStreak && (
                  <p
                    data-testid="path-day-streak"
                    className="flex items-center gap-2 text-xl font-bold"
                  >
                    <Flame />
                    {formatText(streakText(t, result.path.dayStreak))}
                  </p>
                )}
                <p className="text-ink-2">{formatText(t.path.tomorrow)}</p>
              </div>
            )}
            {result.path && !dayDone && (
              <p data-testid="path-sticker" className={cardClass}>
                <Sticker id={result.path.stickerId} size={64} tilt={-6} />
                <span>
                  {formatText(
                    t.path.newSticker.replace('{sticker}', stickerName(t, result.path.stickerId)),
                  )}
                </span>
              </p>
            )}
            {reached && !isTimed && (
              <p
                data-testid="round-end-level"
                className={`${cardClass} ${line.kind === 'leveledUp' ? 'level-up-moment text-xl' : ''}`}
              >
                <Thing name="star-gold" size={line.kind === 'leveledUp' ? 56 : 40} />
                <span>
                  {formatText(levelLine)}
                  {newsLine && (
                    <span
                      data-testid="round-end-news"
                      className="block text-[17px] font-normal text-ink-2"
                    >
                      {formatText(newsLine)}
                    </span>
                  )}
                </span>
              </p>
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
            {snakeSessionStats.maxSnakeLength > 0 && (
              <SnakeSessionSummary stats={snakeSessionStats} />
            )}
            {isTimed && (
              <dl className="ui-card grid grid-cols-2 gap-x-3 px-4 py-2">
                <Figure
                  label={formatText(t.gameScreen.factDrill.bestStreakLabel)}
                  value={bestStreak}
                />
                <Figure
                  label={formatText(t.gameScreen.factDrill.finalAccuracyLabel)}
                  value={`${roundAccuracy(round)}%`}
                />
              </dl>
            )}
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
          <div className="ui-sign-row shrink-0 pb-[max(1.75rem,env(safe-area-inset-bottom))] pt-5">
            <SignButton sign="home" label={formatText(t.gameMenu.home)} onClick={handleMenu} />
            <SignButton
              sign={reached ? 'play' : 'again'}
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

const Figure: React.FC<{ label: string; value: string | number }> = ({ label, value }) => (
  <div className="flex flex-wrap items-baseline justify-center gap-x-2">
    <dt className="ui-label">{label}</dt>
    <dd className="text-xl font-bold tabular-nums">{value}</dd>
  </div>
);

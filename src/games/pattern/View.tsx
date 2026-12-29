/**
 * Laulurong in the lit world (ADR 0008): a train of singers goes round a clearing and their pattern
 * is its song, so a wrong one is heard as well as seen. The child fills the empty cars, makes a song
 * of its own, and finds whom the magpie swapped. From grade 2 on its own song is laid on a board of
 * high and low notes, and the last train sings one to repeat. A draft (`?proov`): the last two trains to
 * fill carry one animal in sizes.
 */
import React, { useMemo, useRef, useState } from 'react';
import { Ear, Music, Volume2 } from 'lucide-react';
import { Magpie } from '../../components/animals/Magpie';
import { markAsked, markNudge, useFirstMove } from '../../components/markFirst';
import { PaidHintButtons, SignButton } from '../../components/shared';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import { animalName } from '../../curriculum/packs/language/spatialSentences';
import { canSing } from '../../engine/audio';
import { HEIGHTS, songOf } from '../../engine/song';
import { BY_EAR_FROM, trainfulOf } from '../../engine/echo';
import { CARS, SINGERS, withFamilies, type Singer, type SongTask } from '../../engine/songTrain';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import { isGrown } from '../../learner';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { PatternProblem } from '../../types/game';
import { isDraft } from '../../utils/draft';
import { fill } from '../../utils/fill';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { Board } from './Board';
import {
  BESIDE,
  carAt,
  FAMILY_SIZES,
  familyFoot,
  layBoard,
  layTrain,
  laySingers,
  streakFoot,
  type TrainLayout,
} from './layout';
import { pictureUrl, RAILWAY } from './pictures';
import { SingerButton } from './Singers';
import { paintTrain } from './paintTrain';
import { Steam, Train, type CarState } from './Train';
import { familyOf, isFull, mineOf, repeatedOf, useSong, type Echo, type Song } from './useSong';

interface PatternViewProps extends Omit<GameViewProps, 'problem'> {
  problem: PatternProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const PatternView: React.FC<PatternViewProps> = ({
  problem,
  level = 1,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const locale = getLocale();
  const { formatText } = useProfileText();
  const text = t.games.pattern;
  const ready = RAILWAY.useReady();
  const hints = GAME_CONFIG.pattern?.paidHints ?? [];
  /** Whoever asks for less motion hears the song from a train that stands. */
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');

  const layoutRef = useRef<TrainLayout | null>(null);
  const trainRef = useRef<HTMLDivElement>(null);
  const roll = (share: number) => {
    if (trainRef.current && layoutRef.current)
      paintTrain(trainRef.current, layoutRef.current, still ? 0 : share);
  };
  const grown = useGameStore((state) => isGrown(state.activeLearnerProfile));
  const best = usePlaySessionStore((state) => state.best);
  const [draft] = useState(isDraft);
  const tasks = useMemo(
    () => (draft ? withFamilies(problem.tasks, problem.families ?? []) : problem.tasks),
    [draft, problem],
  );
  const play = useSong(
    { uid: problem.uid, tasks },
    { ready, paused, soundEnabled, grown, onAnswer },
    roll,
  );
  const { song, shareRef, seat, tapCar, go, hear, singFree, goOn, help } = play;
  const { phase, turn, own, seats, sings, leaving, known, leaves, puffs, echo, said } = song;
  const task = tasks[turn]!;
  const family = familyOf(song, task);
  const cast = family?.cast;
  const heightOf = (part: Singer) => cast?.[part]?.height ?? 0;
  const looks = (part: Singer) => {
    const note = cast?.[part];
    return note ? { who: note.who, scale: FAMILY_SIZES[note.height]! } : { who: part, scale: 1 };
  };
  const nameOf = (part: Singer) => {
    const name = animalName(looks(part).who, locale);
    if (!cast) return name;
    const height = heightOf(part);
    const size = height === 0 ? text.big : height === HEIGHTS - 1 ? text.small : text.middle;
    return fill(size, { who: name });
  };
  const mine = mineOf(song, task);
  const picks = phase === 'listen' || phase === 'seat';
  const seating = picks && mine.length > 0;
  const kinds: readonly Singer[] =
    own || echo
      ? SINGERS
      : SINGERS.filter((who) => task.right.includes(who)).sort((a, b) => heightOf(a) - heightOf(b));

  /** The car a new child is shown to fill. */
  const shown = useFirstMove() && phase === 'seat' ? mine.find((i) => !seats[i]) : undefined;

  const labelOf = (who: Singer | null, i: number) =>
    (who ? text.car.replace('{who}', nameOf(who)) : text.emptyCar).replace('{n}', String(i + 1));
  const onBoard = own && grown;
  /** Those under leaves are told by ear, so nobody hides who cannot be heard as the train comes. */
  const heard = useMemo(
    () =>
      soundEnabled &&
      task.kind === 'fill' &&
      Object.values(task.cast ?? {}).every(({ who }) => canSing(who)),
    [soundEnabled, task],
  );
  const byEar = family?.hidden === true && heard;
  const hides = (i: number) => byEar && !family.empty.includes(i) && phase !== 'joy';
  /** Whoever sings a song to repeat hops, but not for the older ones, who go by ear if they hear. */
  const unseen = phase === 'sounds' && level >= BY_EAR_FROM && soundEnabled;
  const voice = echo?.voice && !unseen ? echo.voice : null;
  const over = phase === 'slip' || phase === 'whole';
  const record = Math.max(best?.before ?? 0, best?.made ?? 0);
  const count = (line: string, of: number) => (of > 0 ? fill(line, { count: of }) : '');
  const counts = echo
    ? [count(text.echoNow, repeatedOf(echo)), count(text.echoBest, record)].filter(Boolean)
    : [];
  const [first = '', ...rest] = saying(song, task, text, nameOf, byEar).map((line) =>
    formatText(line),
  );
  const more = [...rest, ...counts.map((line) => formatText(line))];
  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) help(() => spendStars?.(cost) ?? false);
  };

  const cars = onBoard
    ? EMPTY_TRAIN
    : echo
      ? echoCars(echo, phase, text, labelOf)
      : seats.map((who, i) => ({
          ...(who ? looks(who) : { who }),
          label: hides(i) ? fill(text.hiddenCar, { n: i + 1 }) : labelOf(who, i),
          empty: picks && !who,
          sings: sings === i || phase === 'joy',
          leaves: leaving.includes(i),
          known: known.includes(i) && phase === 'find',
          first: i === shown,
          covered: leaves === 'on' || hides(i),
          stirs: hides(i) && sings === i,
          blown: leaves === 'off' || (byEar && !family.empty.includes(i) && phase === 'joy'),
        }));

  const button =
    'pointer-events-auto rounded-full font-bold text-ink active:scale-95 disabled:opacity-50';
  const round = `${button} world-say grid size-12 place-items-center`;
  const keep = own && (
    <button
      type="button"
      data-testid="song-keep"
      aria-label={formatText(t.songs.keep)}
      disabled={phase !== 'seat' || !isFull(song) || said !== null}
      onClick={play.keepSong}
      className={`${button} world-say flex h-12 min-w-12 items-center justify-center gap-2 px-4 max-[359px]:px-3 ${grown ? 'low:order-last' : ''}`}
    >
      <Music size={24} strokeWidth={2.5} aria-hidden />
      <span className="max-[359px]:hidden">{formatText(t.songs.keep)}</span>
    </button>
  );

  return (
    <div
      className="absolute inset-0 isolate"
      data-qa-goal={
        import.meta.env.DEV
          ? `${phase} ${echo ? echo.song.join() : task.kind === 'swap' ? task.bad : task.right.join()}`
          : undefined
      }
    >
      <WorldFrame
        taskKey={`${problem.uid} ${turn} ${own}`}
        ready={ready}
        status={[first, ...more].filter(Boolean).join(' ')}
        prompt={null}
        // Its own words stand in the middle of the ring on a low screen, and else under the bar.
        taskFoot={family ? familyFoot : streakFoot}
        hint={
          onBoard || echo ? null : (
            <PaidHintButtons
              hints={hints}
              stars={stars}
              isOff={() => own || !(seating || (phase === 'find' && known.length === 0))}
              onHintClick={buyHint}
              placement="inline"
            />
          )
        }
      >
        {(screen, safe) => {
          const layout = layTrain(screen, safe);
          const { size, ring, back, buttons, middle, loop, low } = layout;
          const board = onBoard ? layBoard(safe) : null;
          const words = board?.words ?? layout.words;
          const row = board ? board.signs : buttons;
          const wraps = board ? board.beside : low ? BESIDE : null;
          const cells = laySingers(layout, kinds.length);
          return (
            <HandOver layout={layout} layoutRef={layoutRef} paint={() => roll(shareRef.current)}>
              {[back, ring].map(
                (at) =>
                  at && (
                    <img
                      key={at === back ? 'back' : 'ring'}
                      src={pictureUrl(loop)}
                      alt=""
                      draggable={false}
                      className={`absolute max-w-none ${back && at === ring ? 'clearing-fades' : ''}`}
                      style={{ ...at, height: 'auto' }}
                    />
                  ),
              )}
              <div inert={onBoard}>
                <Train
                  trainRef={trainRef}
                  layout={layout}
                  turn={`${turn} ${own} ${echo ? trainfulOf(echo.at) : ''}`}
                  cars={cars}
                  onCar={tapCar}
                />
              </div>
              {board && (
                <Board
                  layout={board}
                  notes={songOf(seats, song.heights)}
                  picked={song.picked}
                  lit={song.lit}
                  sings={sings}
                  nameOf={nameOf}
                  onPick={play.pick}
                  onPlace={play.place}
                />
              )}
              <div
                data-testid="world-prompt"
                {...markAsked}
                className="world-say world-prompt pointer-events-none absolute z-[1510] grid min-h-11 w-max -translate-x-1/2 place-content-center rounded-xl px-4 py-1.5 text-center font-bold leading-tight text-ink max-[359px]:px-2.5 max-[359px]:py-1 md:px-6 md:py-2 low:px-3 low:py-1"
                style={{
                  left: words.x,
                  top: words.top,
                  maxWidth: echo ? safe.width - 16 : words.most,
                }}
              >
                <p className="text-balance">{first}</p>
                {more.length > 0 && (
                  <p className="world-prompt-sub flex flex-wrap justify-center gap-x-4 text-balance">
                    {more.map((line) => (
                      <span key={line}>{line}</span>
                    ))}
                  </p>
                )}
              </div>
              {!still && <Steam layout={layout} puffs={puffs} />}
              {phase === 'covers' && (
                <div
                  aria-hidden
                  className="magpie-passes pointer-events-none absolute left-0 z-[1150]"
                  style={
                    {
                      top: middle.y,
                      '--from': `${-140 * size}px`,
                      '--over': `${middle.x}px`,
                      '--to': `${screen.width + 140 * size}px`,
                    } as React.CSSProperties
                  }
                >
                  <Magpie size={size * 1.3} />
                </div>
              )}
              {seating &&
                !onBoard &&
                kinds.map((who, i) => (
                  <SingerButton
                    key={`${turn} ${own} ${who}`}
                    {...looks(who)}
                    part={who}
                    name={nameOf(who)}
                    cell={cells[i]!}
                    first={shown !== undefined && task.right[shown] === who}
                    onPick={() => seat(who)}
                    onDrop={(x, y) => {
                      const car = carAt(layout, x, y);
                      if (car !== null && mine.includes(car)) seat(who, car);
                    }}
                  />
                ))}
              {echo &&
                kinds.map((who, i) => (
                  <SingerButton
                    key={who}
                    who={who}
                    name={nameOf(who)}
                    cell={cells[i]!}
                    first={false}
                    sings={voice?.who === who}
                    note={voice?.note}
                    onPick={() => play.echoes(who)}
                    onDrop={() => play.echoes(who)}
                  />
                ))}
              {(seating || phase === 'find' || (echo && !over)) && (
                <div
                  className={`pointer-events-none absolute z-[1510] flex w-max -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 ${wraps ? 'flex-wrap' : ''}`}
                  style={{
                    left: row.x,
                    top: row.y,
                    width: wraps ?? undefined,
                  }}
                >
                  {!onBoard && (
                    <button
                      type="button"
                      data-testid="train-hear"
                      aria-label={text.hear}
                      disabled={echo !== null && phase !== 'echoes'}
                      onClick={hear}
                      className={round}
                    >
                      <Volume2 size={26} aria-hidden />
                    </button>
                  )}
                  {seating && !own && (
                    <button
                      type="button"
                      data-testid="train-free"
                      aria-label={text.own}
                      onClick={singFree}
                      className={round}
                    >
                      <Music size={26} strokeWidth={2.5} aria-hidden />
                    </button>
                  )}
                  {seating && !own && grown && (
                    <button
                      type="button"
                      data-testid="train-echo"
                      aria-label={text.echo}
                      onClick={play.echoNow}
                      className={round}
                    >
                      <Ear size={26} strokeWidth={2.5} aria-hidden />
                    </button>
                  )}
                  {echo && repeatedOf(echo) > 0 && (
                    <SignButton
                      sign="done"
                      label={text.echoDone}
                      data-testid="echo-done"
                      onClick={play.echoDone}
                      className="pointer-events-auto"
                    />
                  )}
                  {seating && (
                    <SignButton
                      sign="play"
                      label={onBoard ? t.songs.play : text.go}
                      data-testid="train-go"
                      disabled={phase !== 'seat' || !isFull(song)}
                      {...markNudge(phase === 'seat' && isFull(song) && !own)}
                      onClick={go}
                      className={`world-go pointer-events-auto ${low && !onBoard ? 'order-last' : ''}`}
                    />
                  )}
                  {keep}
                  {own && (
                    <SignButton
                      sign="next"
                      main={!grown}
                      label={text.goOn}
                      data-testid="train-on"
                      onClick={goOn}
                      className="pointer-events-auto"
                    />
                  )}
                </div>
              )}
            </HandOver>
          );
        }}
      </WorldFrame>
    </div>
  );
};

/** Under the board, whose blur is dear to draw anew: nothing moves on it. */
const EMPTY_TRAIN = Array.from({ length: CARS }, (): CarState => ({
  who: null,
  label: '',
  empty: false,
  sings: false,
  leaves: false,
  known: false,
  first: false,
  covered: false,
  stirs: false,
  blown: false,
}));

/** The eight cars of a song to repeat: leaves over whoever is still to be sung. */
function echoCars(
  { song, at, shown, voice }: Echo,
  phase: Song['phase'],
  text: ReturnType<typeof useTranslation>['games']['pattern'],
  labelOf: (who: Singer | null, car: number) => string,
): CarState[] {
  // The last one of a trainful is seen to sit down before the next trainful comes.
  const from = trainfulOf(
    phase === 'echoes' && voice && at > 0 ? at - 1 : Math.min(at, song.length - 1),
  );
  return Array.from({ length: CARS }, (_, car) => {
    const place = from + car;
    const who = song[place] ?? null;
    const sung = phase !== 'sounds' && (place < at || phase === 'whole' || (shown && place === at));
    const covered = who !== null && !sung;
    return {
      who,
      label: covered ? fill(text.hiddenCar, { n: car + 1 }) : labelOf(who, car),
      empty: false,
      sings: phase === 'grows' || phase === 'whole',
      leaves: false,
      known: false,
      first: false,
      covered,
      stirs: phase === 'sounds' && voice !== null && place === at,
      blown: false,
    };
  });
}

/** What to do or what happened, and a smaller line under it. */
function saying(
  { phase, turn, own, seats, tapped, said, echo }: Song,
  task: SongTask,
  text: ReturnType<typeof useTranslation>['games']['pattern'],
  nameOf: (who: Singer) => string,
  byEar: boolean,
): string[] {
  if (own) {
    if (!said) return [text.own];
    return [said === 'kept' ? text.kept : text.shelfFull];
  }
  switch (phase) {
    case 'listen':
      if (byEar) return [text.listenHidden];
      if (task.kind === 'fill' && task.cast) return [text.listen, text.sizes];
      return turn === 0 ? [text.listen, text.repeats] : [text.listen];
    case 'seat':
      return [text.whoGoes];
    case 'ride':
      return [text.rides];
    case 'halt':
    case 'home':
      return [text.muddled];
    case 'joy':
      return [text.fits];
    case 'covers':
      return [text.trick];
    case 'find':
      return [text.find];
    case 'nope': {
      const who = tapped === null ? null : seats[tapped];
      return who ? [text.rightPlace.replace('{who}', nameOf(who))] : [text.find];
    }
    case 'mend':
      return task.kind === 'swap'
        ? [text.belongs.replace('{who}', nameOf(task.right[task.bad]!))]
        : [];
    case 'sounds':
      return [text.echo];
    case 'echoes':
      return [text.yourTurn];
    case 'grows':
      return [text.grows];
    case 'slip':
      return [
        echo?.shown ? fill(text.wasNext, { who: nameOf(echo.song[echo.at]!) }) : text.yourTurn,
      ];
    case 'whole':
      return [fill(text.remembered, { count: echo ? repeatedOf(echo) : 0 })];
  }
}

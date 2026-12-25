/**
 * Laulurong in the lit world (ADR 0008): a train of singers goes round a clearing and their pattern
 * is its song, so a wrong one is heard as well as seen. The child fills the empty cars, makes a song
 * of its own, and finds whom the magpie swapped.
 */
import React, { useRef } from 'react';
import { Music, Volume2 } from 'lucide-react';
import { Magpie } from '../../components/animals/Magpie';
import { markAsked, markNudge, useFirstMove } from '../../components/markFirst';
import { PaidHintButtons, SignButton } from '../../components/shared';
import { promptExtra } from '../../components/world/fit';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import { animalName } from '../../curriculum/packs/language/spatialSentences';
import { SINGERS, type Singer, type SongTask } from '../../engine/songTrain';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import type { PatternProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { BESIDE, carAt, isLowRing, layTrain, laySingers, type TrainLayout } from './layout';
import { pictureUrl, RAILWAY } from './pictures';
import { SingerButton } from './Singers';
import { paintTrain } from './paintTrain';
import { Steam, Train } from './Train';
import { isFull, mineOf, useSong, type Song } from './useSong';

interface PatternViewProps extends Omit<GameViewProps, 'problem'> {
  problem: PatternProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const PatternView: React.FC<PatternViewProps> = ({
  problem,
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
  const { song, shareRef, seat, tapCar, go, hear, singFree, goOn, help } = useSong(
    problem,
    { ready, paused, soundEnabled, onAnswer },
    roll,
  );
  const { phase, turn, own, seats, sings, leaving, known, leaves, puffs } = song;
  const task = problem.tasks[turn]!;
  const mine = mineOf(song, task);
  const picks = phase === 'listen' || phase === 'seat';
  const seating = picks && mine.length > 0;
  const kinds: readonly Singer[] = own
    ? SINGERS
    : SINGERS.filter((who) => task.right.includes(who));

  /** The car a new child is shown to fill. */
  const shown = useFirstMove() && phase === 'seat' ? mine.find((i) => !seats[i]) : undefined;

  const nameOf = (who: Singer) => animalName(who, locale);
  const labelOf = (who: Singer | null, i: number) =>
    (who ? text.car.replace('{who}', nameOf(who)) : text.emptyCar).replace('{n}', String(i + 1));
  const [first = '', more = ''] = saying(song, task, text, nameOf).map((line) => formatText(line));
  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) help(() => spendStars?.(cost) ?? false);
  };

  const button = 'pointer-events-auto rounded-full font-bold text-ink active:scale-95';

  return (
    <div
      className="absolute inset-0 isolate"
      data-qa-goal={
        import.meta.env.DEV
          ? `${phase} ${task.kind === 'swap' ? task.bad : task.right.join()}`
          : undefined
      }
    >
      <WorldFrame
        taskKey={`${problem.uid} ${turn} ${own}`}
        ready={ready}
        status={[first, more].filter(Boolean).join(' ')}
        prompt={null}
        // Its own words stand in the middle of the ring on a low screen, and else under the bar.
        taskFoot={(room) => (isLowRing(room) ? 0 : 90 + promptExtra(room))}
        hint={
          <PaidHintButtons
            hints={hints}
            stars={stars}
            isOff={() => own || !(seating || (phase === 'find' && known.length === 0))}
            onHintClick={buyHint}
            placement="inline"
          />
        }
      >
        {(screen, safe) => {
          const layout = layTrain(screen, safe);
          const { size, ring, back, buttons, middle, loop, low, words } = layout;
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
              <Train
                trainRef={trainRef}
                layout={layout}
                turn={`${turn} ${own}`}
                cars={seats.map((who, i) => ({
                  who,
                  label: labelOf(who, i),
                  empty: picks && !who,
                  sings: sings === i || phase === 'joy',
                  leaves: leaving.includes(i),
                  known: known.includes(i) && phase === 'find',
                  first: i === shown,
                  covered: leaves === 'on',
                  blown: leaves === 'off',
                }))}
                onCar={tapCar}
              />
              <div
                data-testid="world-prompt"
                {...markAsked}
                className="world-say world-prompt pointer-events-none absolute z-[1070] grid min-h-11 w-max -translate-x-1/2 place-content-center rounded-xl px-4 py-1.5 text-center font-bold leading-tight text-ink max-[359px]:px-2.5 max-[359px]:py-1 md:px-6 md:py-2 low:px-3 low:py-1"
                style={{ left: words.x, top: words.top, maxWidth: words.most }}
              >
                <p className="text-balance">{first}</p>
                {more && <p className="world-prompt-sub text-balance">{more}</p>}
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
                kinds.map((who, i) => (
                  <SingerButton
                    key={`${turn} ${own} ${who}`}
                    who={who}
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
              {(seating || phase === 'find') && (
                <div
                  className={`pointer-events-none absolute z-[1060] flex -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2 ${low ? 'flex-wrap' : ''}`}
                  style={{
                    left: buttons.x,
                    top: buttons.y,
                    width: low ? BESIDE : undefined,
                  }}
                >
                  <button
                    type="button"
                    data-testid="train-hear"
                    aria-label={text.hear}
                    onClick={hear}
                    className={`${button} world-say grid size-12 place-items-center`}
                  >
                    <Volume2 size={26} aria-hidden />
                  </button>
                  {seating && !own && (
                    <button
                      type="button"
                      data-testid="train-free"
                      aria-label={text.own}
                      onClick={singFree}
                      className={`${button} world-say grid size-12 place-items-center`}
                    >
                      <Music size={26} strokeWidth={2.5} aria-hidden />
                    </button>
                  )}
                  {seating && (
                    <SignButton
                      sign="play"
                      label={text.go}
                      data-testid="train-go"
                      disabled={phase !== 'seat' || !isFull(song)}
                      {...markNudge(phase === 'seat' && isFull(song))}
                      onClick={go}
                      className={`world-go pointer-events-auto ${low ? 'order-last' : ''}`}
                    />
                  )}
                  {own && (
                    <SignButton
                      sign="next"
                      main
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

/** What to do or what happened, and a smaller line under it. */
function saying(
  { phase, turn, own, seats, tapped }: Song,
  task: SongTask,
  text: ReturnType<typeof useTranslation>['games']['pattern'],
  nameOf: (who: Singer) => string,
): string[] {
  if (own) return [text.own];
  switch (phase) {
    case 'listen':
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
  }
}

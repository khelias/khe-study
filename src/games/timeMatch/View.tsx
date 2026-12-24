/**
 * Päev kellaga in the lit world (ADR 0008): the child turns the hands to a time, the wood follows
 * from dawn to night, and what the sentence says happens there; at the end a running clock is stopped.
 */
import React, { useRef } from 'react';
import { useFirstMove } from '../../components/markFirst';
import { Picture } from '../../components/pictures/Picture';
import { PaidHintButtons } from '../../components/shared';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import { partOfDay, sameHour } from '../../engine/dayClock';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { TimeMatchProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { Dial } from './Dial';
import { layDay, type DayLayout } from './layout';
import { paintDay } from './paintDay';
import { DAY_PICTURES } from './pictures';
import { sayLater, sayTime, sayWhen } from './sayTime';
import { useDayClock, type Day } from './useDayClock';
import { Wood } from './Wood';

interface TimeMatchViewProps extends Omit<GameViewProps, 'problem'> {
  problem: TimeMatchProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const TimeMatchView: React.FC<TimeMatchViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const first = useFirstMove();
  const { formatText } = useProfileText();
  const text = t.games.time_match;
  const { style } = problem;
  const ready = DAY_PICTURES.useReady();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hints = GAME_CONFIG.time_match?.paidHints ?? [];

  const layoutRef = useRef<DayLayout | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const paint = (minutes: number) => {
    if (stageRef.current && layoutRef.current) {
      paintDay(stageRef.current, layoutRef.current, minutes);
    }
  };
  const { day, timeRef, turn, rest, stop, skip, setHour } = useDayClock(
    problem,
    { ready, paused, still, soundEnabled, onAnswer },
    paint,
  );
  const { phase, shown, goal, result } = day;
  const use = phase === 'set' || phase === 'came' || phase === 'film' ? 'turn' : 'stop';
  const byKeyRef = useRef(false);

  const said = saying(day, problem, t);
  const [say, more] = [formatText(said[0]), formatText(said[1] ?? '')];

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) setHour(() => spendStars?.(cost) ?? false);
  };

  return (
    <div
      ref={stageRef}
      className="absolute inset-0 isolate"
      onKeyDownCapture={() => (byKeyRef.current = true)}
      onPointerDownCapture={() => (byKeyRef.current = false)}
    >
      <WorldFrame
        taskKey={problem.uid}
        ready={ready}
        status={[say, more].filter(Boolean).join(' ')}
        prompt={null}
        className="day"
        hint={
          (phase === 'set' || phase === 'came') && (
            <PaidHintButtons
              hints={hints}
              stars={stars}
              isOff={() => phase !== 'set' || day.hinted || sameHour(day.at, goal)}
              onHintClick={buyHint}
              placement="inline"
            />
          )
        }
      >
        {(screen, safe) => {
          const layout = layDay(screen, safe);
          const { words } = layout;
          return (
            <HandOver layout={layout} layoutRef={layoutRef} paint={() => paint(timeRef.current)}>
              <Wood layout={layout} shown={shown} />
              <Dial
                layout={layout}
                use={use}
                off={phase !== 'set' && phase !== 'run'}
                label={use === 'turn' ? text.clock : text.stopIt}
                says={(minutes) => sayWhen(minutes, style, t)}
                time={timeRef}
                step={problem.step}
                autoFocus={byKeyRef.current}
                onTurn={turn}
                onRest={rest}
                onStop={stop}
                firstTo={first && phase === 'set' ? goal : null}
              />
              <div
                data-testid="world-prompt"
                data-qa-goal={import.meta.env.DEV ? `${phase} ${goal}` : undefined}
                className="world-say pointer-events-none absolute z-40 w-max -translate-x-1/2 rounded-lg px-4 py-1.5 text-center font-bold leading-tight text-ink"
                style={{ left: words.x, bottom: words.bottom, maxWidth: words.most }}
              >
                <p className="text-balance text-[21px] max-[359px]:text-lg">{say}</p>
                {phase === 'stopped' && !!result?.stars && (
                  <p aria-hidden>
                    {Array.from({ length: result.stars }, (_, i) => (
                      <Picture key={i} of="⭐" size={26} /> // design-lint-allow emoji: names the picture
                    ))}
                  </p>
                )}
                {more && <p className="text-balance text-base">{more}</p>}
              </div>
              {phase === 'film' && (
                <button
                  type="button"
                  data-testid="day-skip"
                  aria-label={text.goOn}
                  autoFocus={byKeyRef.current}
                  onClick={skip}
                  className="absolute inset-0 z-50"
                />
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
  { phase, turn, at, reading, shown, goal, result }: Day,
  { events, style, start, later }: TimeMatchProblem,
  t: ReturnType<typeof useTranslation>,
): [string, string?] {
  const text = t.games.time_match;
  const happens = shown && `${text.events[shown]}!`;
  switch (phase) {
    case 'set': {
      const event = text.events[events[turn]!.id];
      const from = events[turn - 1]?.at ?? start;
      const ask = later
        ? `${text.itWas.replace('{time}', sayTime(from, style, t))} ${event} ${sayLater(from, goal, t)}.`
        : `${event} ${sayWhen(goal, style, t)}.`;
      if (reading === 'half')
        return [ask, text.half.replace('{now}', text.nowParts[partOfDay(at)])];
      if (reading) return [ask, text.now.replace('{time}', sayTime(at, style, t))];
      return [ask, turn === 0 ? text.turnHands : undefined];
    }
    case 'came':
      return [happens ?? ''];
    case 'film':
      return [happens ?? text.yourDay, text.skip];
    case 'ready':
      return [text.runs];
    case 'run':
      return [
        text.stopAt.replace('{time}', sayTime(goal, style, t)),
        turn === 0 ? text.tapClock : undefined,
      ];
    case 'stopped': {
      if (!result) return [''];
      const { off, stars } = result;
      const how = off === 0 ? text.exact : text.near[stars];
      const by = off < 0 ? text.early : text.lateBy;
      return [how, stars < 3 ? by.replace('{count}', String(Math.abs(off))) : undefined];
    }
  }
}

/**
 * Võidujooks (ADR 0008): a race over rows of stones on the meadow. The squirrel leaps to the stone
 * with the right number, and an animal goes beside it at an even pace; who is beaten makes room for a
 * faster one.
 */
import React, { useRef, useState } from 'react';
import { Animal } from '../../components/animals/Animal';
import { Squirrel } from '../../components/animals/Squirrel';
import { Leaves } from '../../components/animals/Leaves';
import { markFirst, useFirstMove } from '../../components/markFirst';
import { AnswerBadge } from '../../components/shared/AnswerMark';
import { isLow } from '../../components/world/fit';
import { FlatPiece } from '../../components/world/FlatPiece';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import { isAhead, RACE_S, STONES, type Race, type Rival } from '../../engine/race';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { FactDrillProblem } from '../../types/game';
import { clamp } from '../../utils/clamp';
import { layMeadow } from '../mathSnake/layout';
import { MeadowBackdrop } from '../mathSnake/MeadowBackdrop';
import type { GameViewProps } from '../registry';
import { columnAt, layRace, lineAt, type RaceLayout } from './layout';
import { POST, RACE_PICTURES, stoneOf, walkOf } from './pictures';
import { useRace, type Shown } from './useRace';

/** Rows drawn past the one the squirrel stands on, and before it. */
const ROWS = { ahead: 5, behind: 2 };
/** The rival is drawn this many rows away at most, so that it is always seen coming. */
const SIDE = { ahead: 2.35, behind: 0.35 };
/** Against a stone's own unit. */
const SQUIRREL = 0.8;
const RIVAL = 0.62;
/** How fast the meadow goes by for the rival after a leap, as the stones do in `.race-field`. */
const SCROLLS = 9.75;

const rivalShare = ({ seconds }: Race): number => seconds / RACE_S;

/** Moves the rival, beside the stones and on the line, to where it is by now. */
function paintRival(root: HTMLElement, race: Race, layout: RaceLayout, leaps: number): void {
  if (!race.rival) return;
  const beside = root.querySelector<HTMLElement>('[data-rival]');
  const onLine = root.querySelector<HTMLElement>('[data-rival-line]');
  const rows = rivalShare(race) * race.rival.answers - leaps;
  const seen = clamp(rows, -SIDE.behind, SIDE.ahead);
  if (beside) {
    beside.style.transform = `translate(${layout.rival}px, ${layout.foot - seen * layout.row}px) scale(${layout.size})`;
  }
  if (onLine) onLine.style.transform = `translateX(${lineAt(layout, rivalShare(race))}px)`;
}

interface FactDrillViewProps extends Omit<GameViewProps, 'problem'> {
  problem: FactDrillProblem;
  onTimeUp?: (won: boolean) => void;
}

export const FactDrillView: React.FC<FactDrillViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  gameType = '',
  onTimeUp,
  paused = false,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.gameScreen.factDrill;
  const ready = RACE_PICTURES.useReady();
  const toShow = useFirstMove();
  const layoutRef = useRef<RaceLayout | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  /** How many rows the meadow has gone by for the rival, which follows a leap softly. */
  const scrolledRef = useRef(0);
  const paint = (race: Race, dt = 0, settles = still) => {
    if (!rootRef.current || !layoutRef.current) return;
    const left = race.leaps - scrolledRef.current;
    scrolledRef.current =
      settles || Math.abs(left) < 0.01
        ? race.leaps
        : scrolledRef.current + left * (1 - Math.exp(-SCROLLS * dt));
    paintRival(rootRef.current, race, layoutRef.current, scrolledRef.current);
  };
  const { shown, step, raceRef } = useRace(
    problem,
    { gameType, ready, paused, soundEnabled, onAnswer, onTimeUp },
    paint,
  );
  const { race, steps, tried, from: leaptFrom, over } = shown;
  const { fact, stones, rival, leaps } = race;
  const wrong = race.stumble > 0;
  const line = formatText(sayingOf(shown, text));

  return (
    <div className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={`${problem.uid} ${leaps}`}
        taskFoot={(room) => (isLow(room) ? undefined : layRace(room).field.top - room.top)}
        ready={ready}
        status={`${line} ${over ? '' : fact.equation}`}
        prompt={<p className="text-balance font-bold leading-tight text-ink">{line}</p>}
      >
        {(screen, safe) => {
          const layout = layRace(safe);
          const { size, row, foot, sum } = layout;
          const { grass, trees } = layMeadow(screen, safe);
          const yOf = (at: number) => foot - at * row;
          const from = Math.max(0, leaps - ROWS.behind);
          return (
            <HandOver
              layout={layout}
              layoutRef={layoutRef}
              paint={() => paint(raceRef.current.race, 0, still || !!over)}
            >
              <div ref={rootRef} className="absolute inset-0 isolate select-none overflow-clip">
                <MeadowBackdrop grass={grass} trees={trees} />
                <div
                  className="absolute inset-x-0 bottom-0 overflow-clip"
                  style={{ top: layout.field.top }}
                >
                  <div
                    className="race-field absolute left-0 w-full"
                    style={{
                      top: -layout.field.top,
                      transform: `translateY(${leaps * row}px)`,
                    }}
                  >
                    {rival && <Finish layout={layout} y={yOf(rival.answers)} />}
                    {Array.from({ length: leaps + ROWS.ahead + 1 - from }, (_, i) => from + i)
                      .filter((at) => !rival || at < rival.answers + 1)
                      .map((at) => (
                        <React.Fragment key={at}>
                          {Array.from({ length: STONES }, (_, column) => {
                            if (at <= leaps && steps[at] !== column) return null;
                            const x = columnAt(layout, column);
                            const { url, box } = stoneOf(at + column);
                            const next = at === leaps + 1 && !over;
                            const value = stones[column];
                            const right = value === fact.answer;
                            const side = layout.column * 0.96;
                            const look = (
                              <FlatPiece
                                url={url}
                                box={box}
                                x={side / 2}
                                y={side / 2}
                                size={size}
                              />
                            );
                            const place = {
                              left: x - side / 2,
                              top: yOf(at) - side / 2,
                              width: side,
                              height: side,
                            };
                            return next && value !== undefined ? (
                              <button
                                key={column}
                                type="button"
                                data-testid="race-stone"
                                data-qa-correct={import.meta.env.DEV ? right : undefined}
                                // Not `disabled`, which would take the keyboard's focus away with it.
                                aria-disabled={wrong || undefined}
                                onClick={() => step(column)}
                                {...markFirst(toShow && right)}
                                className={`race-stone absolute min-h-0 min-w-0 ${wrong && !right ? 'opacity-60' : ''}`}
                                style={place}
                              >
                                {look}
                                <span
                                  className="font-display absolute inset-0 grid place-items-center leading-none tabular-nums text-ink"
                                  style={{ fontSize: side * (value > 99 ? 0.36 : 0.44) }}
                                >
                                  {value}
                                </span>
                                {wrong && (right || column === tried) && (
                                  <AnswerBadge
                                    mark={right ? 'right' : 'wrong'}
                                    className="-right-0.5 -top-0.5"
                                  />
                                )}
                              </button>
                            ) : (
                              <span
                                key={column}
                                aria-hidden
                                className={`absolute ${at > leaps + 1 ? 'opacity-55' : ''}`}
                                style={place}
                              >
                                {look}
                              </span>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    <div
                      data-testid="race-squirrel"
                      data-leaps={leaps}
                      data-over={over ?? undefined}
                      className="race-runner absolute left-0 top-0 z-10"
                      style={{
                        transform: `translate(${columnAt(layout, steps[leaps] ?? 1)}px, ${yOf(leaps)}px)`,
                      }}
                    >
                      <Leaper
                        key={leaps}
                        way={leaptFrom === null || still ? null : (steps[leaps] ?? 1) - leaptFrom}
                        wrong={wrong}
                        won={over === 'won'}
                        y={layout.column * 0.2}
                        size={size * SQUIRREL}
                      />
                    </div>
                    {over === 'won' && (
                      <Leaves
                        x={columnAt(layout, steps[leaps] ?? 1)}
                        y={yOf(leaps) - 40 * size}
                        size={size}
                      />
                    )}
                  </div>
                </div>
                {rival && (
                  <div
                    data-rival
                    data-testid="race-rival"
                    aria-hidden
                    className={`absolute left-0 top-0 z-10 ${over ? 'race-settles' : ''}`}
                  >
                    <Animal
                      name={over ? `${rival.animal}-right` : walkOf(rival.animal)}
                      x={0}
                      y={16}
                      size={RIVAL}
                    />
                  </div>
                )}
                {rival && <Line layout={layout} race={race} rival={rival} />}
                {!over && (
                  <p
                    data-testid="race-sum"
                    data-qa-answer={fact.answer}
                    className={`world-say absolute z-20 w-max rounded-xl px-5 py-1.5 font-bold leading-tight tabular-nums text-ink ${wrong ? 'race-shakes' : ''}`}
                    style={{
                      left: sum.x,
                      top: sum.y,
                      translate: '-50% -50%',
                      fontSize: Math.min(54, sum.width / 5.6),
                    }}
                  >
                    {fact.equation}&nbsp;=&nbsp;{wrong ? fact.answer : '?'}
                  </p>
                )}
              </div>
            </HandOver>
          );
        }}
      </WorldFrame>
    </div>
  );
};

/** The chequered line past the last row, with its post. */
const Finish: React.FC<{ layout: RaceLayout; y: number }> = ({ layout, y }) => {
  const { column, middle, size } = layout;
  const check = column / 6;
  return (
    <>
      <span
        aria-hidden
        className="race-finish absolute"
        style={{
          left: middle - column * 1.5,
          top: y - column * 0.62,
          width: column * 3,
          height: check * 2,
          backgroundSize: `${check * 2}px ${check * 2}px`,
        }}
      />
      <FlatPiece
        url={POST.url}
        box={POST.box}
        x={middle + column * 1.5}
        y={y - column * 0.5}
        size={size * 0.5}
      />
    </>
  );
};

/** The squirrel on its stone; new there, it comes with a leap, `way` columns to the right. */
const Leaper: React.FC<{
  way: number | null;
  wrong: boolean;
  won: boolean;
  y: number;
  size: number;
}> = ({ way, wrong, won, y, size }) => {
  const [leaps, setLeaps] = useState(way !== null);
  return (
    <div className={leaps ? 'race-leaps' : ''} onAnimationEnd={() => setLeaps(false)}>
      {leaps ? (
        <Animal
          name={(way ?? 0) < 0 ? 'squirrel-walk' : 'squirrel-walk-right'}
          x={0}
          y={y}
          size={size}
        />
      ) : (
        <Squirrel wrong={wrong} cheers={won} x={0} y={y} size={size} />
      )}
    </div>
  );
};

/** The whole race as one line, with both of them on it. */
const Line: React.FC<{ layout: RaceLayout; race: Race; rival: Rival }> = ({
  layout,
  race,
  rival,
}) => {
  const { y, from, to, size } = layout.line;
  const share = race.leaps / rival.answers;
  return (
    <div
      aria-hidden
      className="absolute left-0 top-0 z-20"
      style={{ transform: `translateY(${y}px)` }}
    >
      <span
        className="world-say absolute h-3.5 rounded-full"
        style={{ left: from - 7, width: to - from + 14, top: -7 }}
      />
      <span
        className="absolute h-2 overflow-clip rounded-full"
        style={{ left: from - 4, width: to - from + 8, top: -4 }}
      >
        <span
          className="race-runner absolute inset-0 rounded-full bg-sun"
          style={{ transform: `translateX(${lineAt(layout, share) - to}px)` }}
        />
      </span>
      <FlatPiece url={POST.url} box={POST.box} x={to + 4} y={2} size={0.2 * size} />
      <div data-rival-line className="absolute left-0 top-0">
        <Animal name={walkOf(rival.animal)} x={0} y={0} size={0.3 * size} />
      </div>
      <div
        className="race-runner absolute left-0 top-0"
        style={{ transform: `translateX(${lineAt(layout, share)}px)` }}
      >
        <Animal name="squirrel-right" x={0} y={0} size={0.42 * size} />
      </div>
    </div>
  );
};

/** Whom the child runs against, and how it stands. */
function sayingOf(
  { race, started, over }: Shown,
  text: ReturnType<typeof useTranslation>['gameScreen']['factDrill'],
): string {
  if (!race.rival) return race.stumble > 0 && !over ? text.stumble : text.start;
  const name = text.rivals[race.rival.animal];
  if (over === 'won') return text.won;
  if (over === 'lost') return text.lost.replace('{rival}', name);
  if (!started) return text.start;
  if (race.stumble > 0) return text.stumble;
  if (race.rival.answers - race.leaps <= 2) return text.nearly;
  return isAhead(race) ? text.ahead : text.behind.replace('{rival}', name);
}

/**
 * Tehtesprint (ADR 0008): a race on the clearing. Every right answer is a leap of the squirrel, and an
 * animal runs beside it at an even pace; who is beaten makes room for a faster one.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Delete } from 'lucide-react';
import { Animal } from '../../components/animals/Animal';
import { Leaves } from '../../components/animals/Leaves';
import { markFirst, useFirstMove } from '../../components/markFirst';
import { Clearing } from '../../components/oak/Clearing';
import { FlatPiece } from '../../components/world/FlatPiece';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import { isAhead, RACE_S, type Race } from '../../engine/race';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { FactDrillProblem } from '../../types/game';
import type { GameViewProps } from '../registry';
import { pieceBox, pieceUrl } from '../shapeDash/pictures';
import { layRace, promptEnd, type RaceLayout } from './layout';
import { LEAP, POST, RACE_PICTURES, TRACK, walkOf } from './pictures';
import { useRace, type Shown } from './useRace';

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;
const LEAP_MS = 420;
/** The lanes' distance from the middle of the path, the rival's in front: it is the lower one. */
const LANE = 23;
/** How far before the runners' last place the finish is, so that who wins is past its posts. */
const PAST = 44;
const SQUIRREL = 1.15;
const RIVAL = 0.92;

const xAt = ({ track }: RaceLayout, share: number): number =>
  track.from + (track.to - track.from) * Math.min(1, share);

function paintRival(root: HTMLElement, race: Race, layout: RaceLayout): void {
  const rival = root.querySelector<HTMLElement>('[data-rival]');
  if (!rival) return;
  const x = xAt(layout, race.seconds / RACE_S);
  rival.style.transform = `translate(${x}px, ${layout.track.y + LANE * layout.size}px) scale(${layout.size})`;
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
  const paint = (race: Race) => {
    if (rootRef.current && layoutRef.current) paintRival(rootRef.current, race, layoutRef.current);
  };
  const { shown, type, erase, raceRef } = useRace(
    problem,
    { gameType, ready, paused, soundEnabled, onAnswer, onTimeUp },
    paint,
  );
  const { race, typed, over } = shown;
  const { fact, rival } = race;
  const wrong = race.stumble > 0;
  const line = formatText(sayingOf(shown, text));
  const keysOff = wrong || over !== null;
  const firstDigit = String(fact.answer)[typed.length];

  return (
    <div className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={`${problem.uid} ${race.leaps}`}
        ready={ready}
        hints={0}
        promptTo={promptEnd}
        status={`${line} ${over ? '' : fact.equation}`}
        prompt={<p className="text-balance font-bold leading-tight text-ink">{line}</p>}
      >
        {(screen, safe) => {
          const layout = layRace(screen, safe);
          const { size, track, keys } = layout;
          const unit = size;
          const at = (x: number, y: number) => ({
            transform: `translate(${x}px, ${y}px) scale(${unit})`,
          });
          return (
            <HandOver
              layout={layout}
              layoutRef={layoutRef}
              paint={() => paint(raceRef.current.race)}
            >
              <div ref={rootRef} className="absolute inset-0 isolate select-none overflow-clip">
                <Clearing {...layout.clearing} />
                <div
                  aria-hidden
                  className="absolute inset-x-0"
                  style={{
                    top: track.y - (TRACK.height / 2) * unit,
                    height: TRACK.height * unit,
                    backgroundImage: `url(${TRACK.url})`,
                    backgroundSize: `${TRACK.width * unit}px 100%`,
                  }}
                />
                <Post layout={layout} />
                <div
                  aria-hidden
                  className="race-finish absolute"
                  style={{
                    left: track.to - (PAST + 11) * unit,
                    top: track.y - 47 * unit,
                    width: 22 * unit,
                    height: 94 * unit,
                    backgroundSize: `${11 * unit}px ${11 * unit}px`,
                  }}
                />
                <div
                  data-testid="race-squirrel"
                  data-leaps={race.leaps}
                  data-over={over ?? undefined}
                  className="race-runner absolute left-0 top-0"
                  style={at(xAt(layout, race.leaps / rival.answers), track.y - LANE * unit)}
                >
                  <Runner leaps={race.leaps} stumbles={wrong} />
                </div>
                <div data-rival data-testid="race-rival" className="absolute left-0 top-0">
                  <Animal name={walkOf(rival.animal)} x={0} y={0} size={RIVAL} />
                </div>
                {over === 'won' && (
                  <div className="absolute left-0 top-0" style={at(track.to, track.y - 60 * unit)}>
                    <Leaves x={0} y={0} size={1.4} />
                  </div>
                )}
                <Steps layout={layout} race={race} />
                <div
                  className={`absolute flex flex-col ${over ? 'invisible' : ''}`}
                  style={{ left: keys.left, top: keys.top, width: keys.width }}
                >
                  <p
                    data-testid="race-sum"
                    data-qa-answer={fact.answer}
                    className={`world-say mx-auto mb-2 flex h-16 w-fit items-center rounded-lg px-5 font-bold tabular-nums text-ink ${wrong ? 'race-shakes' : ''}`}
                    style={{ fontSize: Math.min(40, keys.width / 9) }}
                  >
                    {fact.equation}&nbsp;=&nbsp;
                    {wrong ? (
                      <>
                        <s className="mr-2 text-bad">{typed}</s>
                        <span>{fact.answer}</span>
                      </>
                    ) : (
                      // A place for every digit: with one filled the child sees that more are wanted.
                      Array.from(String(fact.answer), (_, i) => (
                        <span key={i} className="race-digit">
                          {typed[i] ?? ''}
                        </span>
                      ))
                    )}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {DIGITS.map((digit) => (
                      <Key
                        key={digit}
                        height={keys.key}
                        off={keysOff}
                        first={toShow && digit === firstDigit}
                        onPress={() => type(digit)}
                      >
                        {digit}
                      </Key>
                    ))}
                    <Key
                      height={keys.key}
                      off={keysOff || typed === ''}
                      label={formatText(text.clearLabel)}
                      onPress={erase}
                    >
                      <Delete size={28} strokeWidth={2.5} aria-hidden />
                    </Key>
                    <Key
                      height={keys.key}
                      off={keysOff}
                      first={toShow && firstDigit === '0'}
                      onPress={() => type('0')}
                    >
                      0
                    </Key>
                  </div>
                </div>
              </div>
            </HandOver>
          );
        }}
      </WorldFrame>
    </div>
  );
};

const Key: React.FC<{
  height: number;
  off: boolean;
  label?: string;
  first?: boolean;
  onPress: () => void;
  children: React.ReactNode;
}> = ({ height, off, label, first = false, onPress, children }) => (
  <button
    type="button"
    aria-label={label}
    // Not `disabled`, which would take the keyboard's focus away with it.
    aria-disabled={off || undefined}
    onClick={onPress}
    {...markFirst(first)}
    className="ui-btn min-h-0 px-0 text-3xl tabular-nums"
    style={{ height }}
  >
    {children}
  </button>
);

/** The post of the finish, on the far side of the path. */
const Post: React.FC<{ layout: RaceLayout }> = ({ layout }) => (
  <FlatPiece
    url={POST.url}
    box={POST.box}
    x={layout.track.to - PAST * layout.size}
    y={layout.track.y - 47 * layout.size}
    size={layout.size * 0.62}
  />
);

/** A mark along the path for every answer it takes, filled as far as the squirrel is. */
const Steps: React.FC<{ layout: RaceLayout; race: Race }> = ({ layout, race }) => (
  <>
    {Array.from({ length: race.rival.answers }, (_, i) => (
      <span
        key={i}
        aria-hidden
        className={`absolute rounded-full ${i < race.leaps ? 'bg-sun' : 'bg-surface'}`}
        style={{
          width: 9 * layout.size,
          height: 9 * layout.size,
          left: xAt(layout, (i + 1) / race.rival.answers) - 4.5 * layout.size,
          top: layout.track.y + 58 * layout.size,
        }}
      />
    ))}
  </>
);

/** The squirrel, waiting, bounding once for every leap, or dizzy. */
const Runner: React.FC<{ leaps: number; stumbles: boolean }> = ({ leaps, stumbles }) => {
  // Which leap is drawn and how far; the latest one that has not begun is at its first frame.
  const [drawn, setDrawn] = useState({ leap: leaps, step: Number(LEAP.length) });
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)');
  useEffect(() => {
    if (calm) return;
    let step = 0;
    const id = setInterval(() => {
      step++;
      setDrawn({ leap: leaps, step });
      if (step >= LEAP.length) clearInterval(id);
    }, LEAP_MS / LEAP.length);
    return () => clearInterval(id);
  }, [leaps, calm]);
  const step = drawn.leap === leaps ? drawn.step : 0;
  const frame = !calm && leaps > 0 && step < LEAP.length ? step : null;
  const name = stumbles ? 'oops' : frame === null ? 'wait' : LEAP[frame]!;
  return (
    <FlatPiece
      url={pieceUrl(name)}
      box={pieceBox(name)}
      x={0}
      y={frame === null || stumbles ? 0 : -14 * Math.sin((Math.PI * (frame + 0.5)) / LEAP.length)}
      size={SQUIRREL}
    />
  );
};

/** Whom the child runs against, and how it stands. */
function sayingOf(
  { race, started, over }: Shown,
  text: ReturnType<typeof useTranslation>['gameScreen']['factDrill'],
): string {
  const name = text.rivals[race.rival.animal];
  if (over === 'won') return text.won;
  if (over === 'lost') return text.lost.replace('{rival}', name);
  if (!started) return text.start.replace('{rival}', name);
  if (race.stumble > 0) return text.stumble;
  if (race.rival.answers - race.leaps <= 2) return text.nearly;
  return isAhead(race) ? text.ahead : text.behind.replace('{rival}', name);
}

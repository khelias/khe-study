/**
 * Kiirem kui harakas in the lit world (ADR 0008): the child grabs the bigger of two heaps of nuts
 * before a magpie flies off with it, and at the end both hoards are counted.
 */
import React, { useEffect, useRef } from 'react';
import { markAsked, markFirst, useFirstMove } from '../../components/markFirst';
import { Animal } from '../../components/animals/Animal';
import { Leaves } from '../../components/animals/Leaves';
import { Magpie } from '../../components/animals/Magpie';
import { OnClearing } from '../../components/oak/Clearing';
import type { Point } from '../../components/oak/layout';
import { Piece } from '../../components/oak/Piece';
import { PaidHintButtons } from '../../components/shared';
import { WorldFrame } from '../../components/world/WorldFrame';
import { answerOf, SIDES, type Grab, type NutPair, type Side } from '../../engine/magpieRace';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { Equal } from 'lucide-react';
import { Sign } from '../../components/shared';
import { useTranslation } from '../../i18n/useTranslation';
import type { CompareSizesProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import {
  BUTTON,
  faceOf,
  hoardNut,
  layRace,
  magpieAt,
  nutsShown,
  nutsToOne,
  pileNuts,
  SIZE,
  type RaceLayout,
} from './layout';
import { NUT_URL, RACE } from './pictures';
import { useRace, type Race } from './useRace';

const SIGNS: Record<Grab, string> = { left: '>', right: '<', equal: '=' };
/** The number or sum on a heap, where the nuts alone do not say it. */
const faceText = ({ faces }: NutPair, side: Side) => faces[side === 'left' ? 0 : 1];
/** The heap the magpie is after, or `null` for both. */
const goalOf = (pair: NutPair): Side | null => {
  const answer = answerOf(pair);
  return answer === 'equal' ? null : answer;
};
const fly = ({ x, y, turned }: ReturnType<typeof magpieAt>) =>
  `translate(${x}px, ${y}px)${turned ? ' scaleX(-1)' : ''}`;
/** Between one nut of a heap taking off and the next. */
const NUT_EVERY_MS = 45;

const Nut: React.FC<Point & { size: number; className?: string; style?: React.CSSProperties }> = ({
  x,
  y,
  size,
  className = '',
  style,
}) => (
  <img
    src={NUT_URL}
    alt=""
    draggable={false}
    className={`pointer-events-none absolute max-w-none ${className}`}
    style={{ width: size, left: x - size / 2, top: y - size, ...style }}
  />
);

/** The nuts of one heap, on their stump or on the way to who got them. */
const Nuts: React.FC<{ race: Race; side: Side; layout: RaceLayout; magpie: Point }> = ({
  race,
  side,
  layout,
  magpie,
}) => {
  const { unit, stumps, squirrel } = layout;
  const face = faceOf(stumps[side], unit);
  const to = race.shared?.mine.includes(side)
    ? { x: squirrel.x, y: squirrel.y - 30 * unit }
    : magpie;
  return pileNuts(nutsShown(race.pair, side)).map((nut, i) => {
    const x = face.x + nut.x * unit;
    const y = face.y + (nut.y + 8) * unit;
    return (
      <Nut
        key={i}
        x={x}
        y={y}
        size={SIZE.nut * unit}
        className={race.shared ? 'nut-carried' : ''}
        style={
          {
            zIndex: 40 - i,
            '--dx': `${to.x - x}px`,
            '--dy': `${to.y - y}px`,
            '--up': `${-60 * unit}px`,
            animationDelay: `${i * NUT_EVERY_MS}ms`,
          } as React.CSSProperties
        }
      />
    );
  });
};

/** A hoard as it is counted, nut by nut. */
const Hoard: React.FC<{ race: Race; side: Side; layout: RaceLayout }> = ({
  race,
  side,
  layout,
}) => {
  const total = side === 'left' ? race.child : race.magpie;
  const toOne = nutsToOne(Math.max(race.child, race.magpie));
  const counted = Math.min(total, race.counted * toOne);
  const { hoards, unit } = layout;
  return (
    <>
      {Array.from({ length: Math.ceil(counted / toOne) }, (_, i) => (
        <Nut
          key={i}
          {...hoardNut(layout, side, i)}
          size={hoards.nut}
          className="world-lay"
          style={{ zIndex: 40 - Math.floor(i / 3) }}
        />
      ))}
      <span
        data-testid={side === 'left' ? 'race-child' : 'race-magpie'}
        className="world-say absolute -translate-x-1/2 rounded-lg px-3 py-0.5 font-bold leading-tight text-ink"
        style={{ left: hoards[side], top: hoards.floor + 6, fontSize: 24 * Math.min(1.3, unit) }}
      >
        {counted}
      </span>
    </>
  );
};

interface CompareSizesViewProps extends Omit<GameViewProps, 'problem'> {
  problem: CompareSizesProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const CompareSizesView: React.FC<CompareSizesViewProps> = ({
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
  const text = t.games.compare_sizes;
  const ready = RACE.useReady();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hints = GAME_CONFIG.compare_sizes?.paidHints ?? [];

  const layoutRef = useRef<RaceLayout | null>(null);
  const magpieRef = useRef<HTMLDivElement>(null);
  const { race, done, grab, hold, wake } = useRace(
    problem,
    { ready, paused, soundEnabled, onAnswer },
    (part, pair) => {
      const layout = layoutRef.current;
      const magpie = magpieRef.current;
      if (layout && magpie)
        magpie.style.transform = fly(magpieAt(layout, goalOf(pair), part, still));
    },
  );
  const { pair, phase, shared } = race;
  const answer = answerOf(pair);
  const goal = goalOf(pair);
  const covered = phase === 'covered' || phase === 'rests';
  const flying = phase === 'flying';

  // A child who plays by keys has no time to walk from one heap to the other.
  useEffect(() => {
    if (!flying || paused) return;
    const press = (event: KeyboardEvent) => {
      // A key still held down is no answer to the next pair.
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key === 'ArrowLeft') grab('left');
      else if (event.key === 'ArrowRight') grab('right');
      else if (event.key === 'ArrowDown' && problem.canBeEqual) grab('equal');
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });

  const nuts = (count: number) =>
    (count === 1 ? text.nuts_one : text.nuts_other).replace('{count}', String(count));
  const said = (side: Side) =>
    faceText(pair, side) ?? (phase === 'shared' ? String(pair[side]) : null);
  const heapName = (side: Side) => {
    const heap = side === 'left' ? text.leftHeap : text.rightHeap;
    return covered ? heap : `${heap}: ${said(side) ?? nuts(pair[side])}`;
  };

  const happened = () => {
    if (race.grab === 'late') return goal ? text.late : text.lateBoth;
    if (race.grab === answer) return goal ? null : text.both;
    return goal ? text.magpieGot : text.wereEqual;
  };
  const sign =
    shared && phase === 'shared' ? `${said('left')} ${SIGNS[answer]} ${said('right')}` : null;
  const result = text.result
    .replace('{child}', String(race.child))
    .replace('{magpie}', String(race.magpie));
  let say: string | null = null;
  if (phase === 'counting') say = done ? result : text.counting;
  else if (phase === 'rests') say = text.resting;
  else if (shared) say = happened();
  else if (race.turn === 0) say = text.start;
  const message = say ? formatText(say) : null;

  /** For a screen reader: what the leaves uncovered, what came of it, and that the game waits. */
  let status = '';
  if (flying) status = SIDES.map(heapName).join('. ');
  else if (!covered || phase === 'rests') status = [sign, message].filter(Boolean).join('. ');

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) hold(() => spendStars?.(cost) ?? false);
  };

  return (
    <div className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={problem.uid}
        ready={ready}
        status={status}
        prompt={
          (sign ?? message) && (
            <div data-testid="race-prompt">
              {sign && <p className="world-prompt-big">{sign}</p>}
              {message && (
                <p className={`text-balance ${sign ? 'world-prompt-sub' : ''}`}>{message}</p>
              )}
            </div>
          )
        }
        hint={
          phase !== 'counting' && (
            <PaidHintButtons
              hints={hints}
              stars={stars}
              isOff={() => !flying || race.held}
              onHintClick={buyHint}
              placement="inline"
            />
          )
        }
      >
        {(screen, safe) => {
          const layout = layRace(screen, safe);
          const { unit, stumps, squirrel, hoards } = layout;
          const counting = phase === 'counting';
          const over = hoards.floor - hoards.nut * 9.4;
          const wrong = shared && race.grab !== answer;
          return (
            <OnClearing layout={layout} layoutRef={layoutRef}>
              {!counting &&
                SIDES.map((side) => (
                  <Piece
                    key={side}
                    name="stump"
                    x={stumps[side].x}
                    y={stumps[side].y}
                    size={SIZE.stump * unit}
                  />
                ))}
              <Piece
                key={wrong ? 'oops' : 'happy'}
                name={wrong ? 'squirrel-oops' : 'squirrel-happy'}
                x={counting ? hoards.left : squirrel.x}
                y={counting ? over : squirrel.y}
                size={SIZE.squirrel * unit}
                act={shared && !wrong ? 'sing' : undefined}
                className={shared && !wrong ? 'world-hop' : ''}
              />
              {!counting &&
                SIDES.map((side) => {
                  const face = faceOf(stumps[side], unit);
                  const label = faceText(pair, side);
                  return (
                    <React.Fragment key={`${race.turn} ${side}`}>
                      <button
                        type="button"
                        data-testid={`race-${side}`}
                        data-qa-correct={import.meta.env.DEV ? answer === side : undefined}
                        aria-label={heapName(side)}
                        disabled={!flying}
                        onClick={() => grab(side)}
                        className="absolute rounded-lg"
                        style={{
                          left: face.x - 79 * unit,
                          width: 158 * unit,
                          top: face.y - 128 * unit,
                          height: 186 * unit,
                        }}
                      >
                        {/* Higher up where the heap says its number, so that the hand does not lie on it. */}
                        <span
                          {...markFirst(first && flying && answer === side)}
                          className={`absolute left-1/2 ${label ? 'top-[36%]' : 'top-1/2'}`}
                        />
                      </button>
                      <span aria-hidden className="pointer-events-none">
                        {covered ? (
                          <Animal
                            name="heap"
                            x={face.x}
                            y={face.y + 14 * unit}
                            size={SIZE.heap * unit}
                          />
                        ) : (
                          <>
                            <Nuts
                              race={race}
                              side={side}
                              layout={layout}
                              magpie={magpieAt(layout, goal, race.flown, still)}
                            />
                            <Leaves x={face.x} y={face.y - 20 * unit} size={unit} />
                            {label && !shared && (
                              <span
                                {...markAsked}
                                className="world-say absolute z-50 -translate-x-1/2 whitespace-nowrap rounded-lg px-3 py-0.5 font-bold leading-tight text-ink"
                                style={{
                                  left: face.x,
                                  top: face.y + 10 * unit,
                                  fontSize: (label.length > 3 ? 28 : 36) * unit,
                                }}
                              >
                                {label}
                              </span>
                            )}
                          </>
                        )}
                      </span>
                    </React.Fragment>
                  );
                })}
              {counting &&
                SIDES.map((side) => <Hoard key={side} race={race} side={side} layout={layout} />)}
              <div
                ref={counting ? undefined : magpieRef}
                data-testid="race-bird"
                aria-hidden
                className="absolute left-0 top-0 z-50 will-change-transform"
                style={{
                  transform: counting
                    ? `translate(${hoards.right}px, ${over}px)`
                    : fly(magpieAt(layout, null, 0, still)),
                }}
              >
                <Magpie size={SIZE.magpie * unit} />
              </div>
              {!counting && (
                <p
                  data-testid="race-score"
                  className="world-say pointer-events-none absolute grid grid-cols-[auto_auto] items-center gap-x-1.5 rounded-lg px-2 py-1 text-base font-bold leading-tight text-ink"
                  style={{
                    left: safe.left + 12,
                    bottom: screen.height - safe.top - safe.height + 12,
                  }}
                >
                  {SIDES.map((side) => (
                    <React.Fragment key={side}>
                      <span className="relative block h-6 w-8">
                        {side === 'left' ? (
                          <Piece name="squirrel-happy" act="stand" x={14} y={23} size={0.34} />
                        ) : (
                          <Animal name="magpie-1" x={19} y={20} size={0.22} />
                        )}
                      </span>
                      <span>
                        <span className="sr-only">
                          {side === 'left' ? text.yours : text.magpies}:{' '}
                        </span>
                        {side === 'left' ? race.child : race.magpie}
                      </span>
                    </React.Fragment>
                  ))}
                </p>
              )}
              {phase === 'rests' ? (
                <FootButton
                  key="go"
                  x={squirrel.x}
                  y={hoards.floor}
                  className="world-go"
                  autoFocus
                  label={text.goOn}
                  onClick={wake}
                >
                  <Sign name="play" size={28} />
                </FootButton>
              ) : (
                problem.canBeEqual &&
                !counting && (
                  <FootButton
                    x={squirrel.x}
                    y={hoards.floor}
                    testId="race-equal"
                    label={text.equal}
                    correct={answer === 'equal'}
                    className="bg-surface"
                    disabled={!flying}
                    onClick={() => grab('equal')}
                  >
                    {/* Two heaps alike say what the sign is for. */}
                    <span aria-hidden className="flex items-center gap-1.5">
                      <TwoNuts />
                      <Equal size={34} strokeWidth={3.5} />
                      <TwoNuts />
                    </span>
                  </FootButton>
                )
              )}
            </OnClearing>
          );
        }}
      </WorldFrame>
    </div>
  );
};

const TwoNuts: React.FC = () => (
  <span className="flex -space-x-2">
    {[0, 1].map((i) => (
      <img key={i} src={NUT_URL} alt="" draggable={false} className="h-7" />
    ))}
  </span>
);

const FootButton: React.FC<{
  x: number;
  y: number;
  className: string;
  testId?: string;
  label: string;
  correct?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ x, y, className, testId, label, correct, onClick, children, ...more }) => (
  <button
    type="button"
    data-testid={testId}
    aria-label={label}
    data-qa-correct={import.meta.env.DEV ? correct : undefined}
    {...more}
    onClick={onClick}
    className={`absolute -translate-x-1/2 rounded-full px-6 max-[359px]:px-4 text-xl font-bold text-ink ${className}`}
    style={{ left: x, top: y, height: BUTTON }}
  >
    {children}
  </button>
);

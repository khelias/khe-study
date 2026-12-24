/**
 * Numbrimadu (ADR 0008): a snake that crawls after the child's finger over a lit meadow. It eats
 * berries and grows until a big apple ripens with a task on it; that one bursts into apples with
 * numbers, and the snake's body carries those it has eaten.
 */
import React, { useRef } from 'react';
import { Animal } from '../../components/animals/Animal';
import { Leaves } from '../../components/animals/Leaves';
import { Magpie } from '../../components/animals/Magpie';
import { markFirst, useFirstMove } from '../../components/markFirst';
import { PaidHintButtons } from '../../components/shared';
import { FlatPiece } from '../../components/world/FlatPiece';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import { askOf, fitsNext } from '../../engine/mathSnake';
import {
  beadsOf,
  decoysOf,
  flightAt,
  MOST_BEADS,
  nearestBerry,
  type Meadow,
} from '../../engine/snakeMeadow';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { MathSnakeProblem, SnakeTask } from '../../types/game';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { layMeadow, type MeadowLayout } from './layout';
import { MeadowBackdrop } from './MeadowBackdrop';
import {
  HEAD_GRID,
  headAt,
  pieceBox,
  pieceUrl,
  SNAKE_PICTURES,
  type Face,
  type SnakePiece,
} from './pictures';
import { useCrawl, type Note } from './useCrawl';

const PRICKLY = 0.62;
/** The big apple against the others, and the room its task has on it. */
const BIG = { size: 1.9, width: 118 };
/** The body's last balls get smaller. */
const TAIL = 6;
/** Every third ball from the head carries a number the snake has eaten. */
const carries = (bead: number): number => (bead % 3 === 2 ? (bead - 2) / 3 : -1);

const Thing: React.FC<{
  name: SnakePiece;
  x?: number;
  y?: number;
  size?: number;
  className?: string;
}> = ({ name, x = 0, y = 0, ...more }) => (
  <FlatPiece url={pieceUrl(name)} box={pieceBox(name)} x={x} y={y} {...more} />
);

/** The face it makes: dizzy after a prick, its mouth open at an apple, at times a blink or its tongue. */
function faceOf({ stun, apples, head }: Meadow, seconds: number, still: boolean): Face {
  if (stun > 0) return 'blink';
  if (apples.some(({ x, y, age }) => age > 0.6 && Math.hypot(x - head.x, y - head.y) < 84)) {
    return 'open';
  }
  if (still) return 'calm';
  const at = seconds % 3.4;
  return at > 3.05 ? 'tongue' : at > 1.4 && at < 1.55 ? 'blink' : 'calm';
}

/** Moves everything that is on its way to where it is by now. */
function paintMeadow(root: HTMLElement, world: Meadow, seconds: number, still: boolean): void {
  const put = (one: HTMLElement, { x, y }: { x: number; y: number }, scale = 1, lift = 0) => {
    one.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    one.style.zIndex = String(10 + Math.round(y + lift));
  };
  const beads = beadsOf(world);
  const last = Math.ceil(world.beads);
  const each = (kind: string, paint: (one: HTMLElement, i: number) => void) =>
    root.querySelectorAll<HTMLElement>(`[data-${kind}]`).forEach(paint);
  const sizeOf = (i: number) => Math.min(1, 0.42 + (0.58 * (last - i)) / TAIL);
  const bead = (one: HTMLElement, i: number) => {
    const at = beads[i];
    one.style.visibility = at ? 'visible' : 'hidden';
    // A ball with a number lies over both its neighbours.
    if (at) put(one, at, sizeOf(i), one.dataset.bead === 'number' ? 30 : 0);
  };
  each('bead', bead);
  each('shade', (one, i) => (i === 0 ? put(one, world.head, 1.12) : bead(one, i - 1)));
  each('head', (one) => {
    put(one, world.head, 1, 40);
    const picture = one.firstElementChild as HTMLElement;
    picture.style.backgroundPosition = headAt(world.angle, faceOf(world, seconds, still));
  });
  const visit = world.magpie;
  const bird = visit && flightAt(visit);
  each('apple', (one) => {
    const apple = world.apples.find(({ id }) => String(id) === one.dataset.apple);
    if (!apple) return;
    if (visit?.phase === 'carries' && visit.apple === apple.id) {
      put(one, { x: bird!.x, y: bird!.y + 4 }, 1, 900);
    } else put(one, apple);
  });
  each('hedgehog', (one) => {
    const hedgehog = world.hedgehogs.find(({ id }) => String(id) === one.dataset.hedgehog);
    if (hedgehog) put(one, hedgehog);
  });
  each('magpie', (one) => {
    if (!visit || !bird) return;
    one.style.transform = `translate(${bird.x}px, ${bird.y - 26}px) scale(${visit.to.x < visit.from.x ? -0.72 : 0.72}, 0.72)`;
  });
}

interface MathSnakeViewProps extends Omit<GameViewProps, 'problem'> {
  problem: MathSnakeProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const MathSnakeView: React.FC<MathSnakeViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  gameType = '',
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.gameScreen.mathSnake;
  const ready = SNAKE_PICTURES.useReady();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const byMouse = useMediaQuery('(hover: hover) and (pointer: fine)');
  const toShow = useFirstMove();
  const hints = GAME_CONFIG[gameType]?.paidHints ?? [];

  const layoutRef = useRef<MeadowLayout | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const paint = (world: Meadow, seconds: number) => {
    if (rootRef.current) paintMeadow(rootRef.current, world, seconds, still);
  };
  const { shown, meet, lead, worldRef, secondsRef, clearOne } = useCrawl(
    problem,
    { ready, paused, soundEnabled, onAnswer },
    paint,
  );
  const laid = () => {
    if (layoutRef.current) meet(layoutRef.current.field);
    if (worldRef.current) paint(worldRef.current, secondsRef.current);
  };

  const world = shown?.world;
  const task = problem.tasks[world?.task ?? 0]!;
  const eaten = world?.eaten ?? [];
  const left = (world?.apples ?? []).map(({ value }) => value);
  const ask = askOf(task, eaten);
  /** The task is on the big apple or out on the meadow. */
  const asked = !!world && world.hungry === 0;
  /** The berry that is nearest to the head, for the first move. */
  const nearest = toShow && world && !asked ? nearestBerry(world) : null;
  const line = formatText(
    !shown?.started && !toShow
      ? byMouse
        ? text.byMouse
        : text.byFinger
      : !asked && !shown?.note
        ? text.berries
        : world?.big && !shown?.note
          ? text.big
          : sayingOf(task, shown?.note ?? null, (world?.rest ?? 0) > 0, text),
  );
  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) clearOne(() => spendStars?.(cost) ?? false);
  };

  return (
    <div className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={`${problem.uid} ${world?.task ?? 0}`}
        ready={ready}
        status={asked ? `${ask}. ${line}` : line}
        prompt={
          <>
            {!asked && (
              <p aria-hidden className="flex justify-center gap-1.5 pb-0.5">
                {Array.from({ length: world?.hungry ?? 0 }, (_, i) => (
                  <span key={i} className="relative block size-7">
                    <Thing name="berry" x={12} y={18} />
                  </span>
                ))}
              </p>
            )}
            <p
              data-testid="snake-ask"
              hidden={!asked || !!world.big}
              className="whitespace-nowrap font-bold leading-tight tabular-nums text-ink"
              // The longest rows still fit beside the lamp.
              style={{ fontSize: `min(32px, calc((100vw - 168px) / ${ask.length * 0.48}))` }}
            >
              {ask}
            </p>
            <p className="world-prompt-sub text-balance">{line}</p>
          </>
        }
        hint={
          <PaidHintButtons
            hints={hints}
            stars={stars}
            isOff={() => !world || world.rest > 0 || decoysOf(world, task).length === 0}
            onHintClick={buyHint}
            placement="inline"
          />
        }
      >
        {(screen, safe) => {
          const layout = layMeadow(screen, safe);
          const { size, at, grass, trees } = layout;
          const leadTo = (event: React.PointerEvent) => {
            const box = event.currentTarget.getBoundingClientRect();
            lead({
              to: {
                x: (event.clientX - box.left - at.x) / size,
                y: (event.clientY - box.top - at.y) / size + 10,
              },
            });
          };
          return (
            <HandOver layout={layout} layoutRef={layoutRef} paint={laid}>
              <div
                data-testid="snake-meadow"
                className="absolute inset-0 isolate touch-none select-none overflow-clip"
                onPointerDown={leadTo}
                onPointerMove={(event) =>
                  (event.pointerType === 'mouse' ? shown?.started : event.buttons > 0) &&
                  leadTo(event)
                }
              >
                <MeadowBackdrop grass={grass} trees={trees} />
                {world && (
                  <div
                    ref={rootRef}
                    className={`absolute left-0 top-0 ${shown.note ? 'snake-shakes' : ''}`}
                    style={{ transform: `translate(${at.x}px, ${at.y}px) scale(${size})` }}
                  >
                    {world.burrows.flat().map((spot, i) => (
                      <Thing key={i} name="burrow" {...spot} />
                    ))}
                    <Shades />
                    {world.stones.map(({ x, y }, i) => (
                      <div key={i} className="absolute" style={{ zIndex: 10 + Math.round(y) }}>
                        <Thing name={i % 2 ? 'stone-2' : 'stone-1'} x={x} y={y} />
                      </div>
                    ))}
                    {world.berries.map(({ id, x, y }) => (
                      <div
                        key={id}
                        data-testid="snake-berry"
                        className="absolute"
                        style={{ zIndex: 10 + Math.round(y) }}
                      >
                        <Thing name="berry" x={x} y={y} className="snake-ripens" />
                        <span
                          {...markFirst(id === nearest?.id)}
                          className="absolute"
                          style={{ left: x, top: y }}
                        />
                      </div>
                    ))}
                    {world.big && (
                      <div
                        key={world.big.id}
                        data-testid="snake-big"
                        role="img"
                        aria-label={ask}
                        className="absolute"
                        style={{
                          left: world.big.x,
                          top: world.big.y,
                          zIndex: 10 + Math.round(world.big.y),
                        }}
                      >
                        <div className="snake-ripens">
                          <div className="snake-calls">
                            <Thing name="apple" size={BIG.size} y={20} />
                            <span
                              className="snake-number whitespace-nowrap text-white"
                              style={{
                                width: BIG.width,
                                left: -BIG.width / 2,
                                top: -10,
                                fontSize: Math.min(34, BIG.width / (ask.length * 0.5)),
                              }}
                            >
                              {ask}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                    {world.apples.map(({ id, value }) => {
                      const fits = fitsNext(task, eaten, value, without(left, value));
                      return (
                        <div
                          key={id}
                          data-apple={id}
                          data-testid="snake-apple"
                          data-qa-correct={fits}
                          role="img"
                          aria-label={String(value)}
                          className="absolute left-0 top-0"
                        >
                          <div className="snake-ripens">
                            <Thing name="apple" />
                            <span
                              className={`snake-number text-white ${value > 99 ? 'text-[20px]' : 'text-[26px]'}`}
                              style={{ top: -16 }}
                            >
                              {value}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                    {Array.from({ length: MOST_BEADS }, (_, i) => (
                      <Bead key={i} at={i} number={world.numbers[carries(i)]} />
                    ))}
                    <SnakeHead />
                    {world.hedgehogs.map(
                      ({ id, away, way }) =>
                        away <= 0 && (
                          <div
                            key={id}
                            data-hedgehog={id}
                            aria-hidden
                            className="absolute left-0 top-0"
                          >
                            <Animal
                              name={way > 0 ? 'hedgehog-walk-right' : 'hedgehog-walk'}
                              x={0}
                              y={12}
                              size={PRICKLY}
                            />
                          </div>
                        ),
                    )}
                    {world.magpie && (
                      <div data-magpie aria-hidden className="absolute left-0 top-0 z-[2000]">
                        <Magpie size={1} />
                      </div>
                    )}
                    {shown.burst && (
                      <div key={shown.burst.id} aria-hidden className="absolute z-[1900]">
                        <Leaves x={shown.burst.x} y={shown.burst.y} size={0.6} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </HandOver>
          );
        }}
      </WorldFrame>
    </div>
  );
};

const without = (values: readonly number[], value: number): number[] => {
  const rest = [...values];
  rest.splice(rest.indexOf(value), 1);
  return rest;
};

// The balls and their shades are moved past React, and a berry eaten renders the meadow anew.
const Shades = React.memo(() => (
  <div aria-hidden className="absolute z-[1] opacity-35">
    {Array.from({ length: MOST_BEADS + 1 }, (_, i) => (
      <div key={i} data-shade className="absolute left-0 top-0">
        <Thing name="shade" />
      </div>
    ))}
  </div>
));
Shades.displayName = 'Shades';

const Bead = React.memo<{ at: number; number: number | undefined }>(({ at, number }) => (
  <div
    data-bead={number === undefined ? '' : 'number'}
    aria-hidden
    className="absolute left-0 top-0"
  >
    <Thing name={number !== undefined ? 'body-number' : at % 3 === 1 ? 'body-dark' : 'body'} />
    {number !== undefined && (
      <span
        className={`snake-number text-ink ${number > 99 ? 'text-[13px]' : 'text-[18px]'}`}
        style={{ top: -13 }}
      >
        {number}
      </span>
    )}
  </div>
));
Bead.displayName = 'Bead';

const SnakeHead: React.FC = () => {
  const [left = 0, top = 0, width = 0, height = 0] = pieceBox('head');
  return (
    <div data-head data-testid="snake-head" aria-hidden className="absolute left-0 top-0">
      <span
        className="absolute"
        style={{
          left,
          top,
          width,
          height,
          backgroundImage: `url(${pieceUrl('head')})`,
          backgroundSize: HEAD_GRID,
        }}
      />
    </div>
  );
};

/** What to do, or what went wrong. */
function sayingOf(
  task: SnakeTask,
  note: Note | null,
  done: boolean,
  text: ReturnType<typeof useTranslation>['gameScreen']['mathSnake'],
): string {
  if (note?.what === 'prick') return text.prick;
  if (note) return text.wrong.replace('{n}', String(note.value));
  if (done) return text.right;
  if (task.kind === 'answer') return text.answer;
  if (task.kind === 'pick') {
    return task.op === '−' ? text.difference : task.count === 3 ? text.three : text.two;
  }
  const [first = 0, second = 0] = task.order;
  if (task.step === null) return first < second ? text.up : text.down;
  return (task.step > 0 ? text.count : text.countBack)
    .replace('{step}', String(Math.abs(task.step)))
    .replace('{first}', String(first));
}

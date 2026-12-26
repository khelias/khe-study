/**
 * Kujundite jooks in the lit world (ADR 0008): a squirrel gets home over a bog by five stretches, each
 * with a move of its own, and at the gate after each the run waits until the right shape is picked.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { markFirst, useFirstMove } from '../../components/markFirst';
import { AnswerBadge } from '../../components/shared/AnswerMark';
import { PaidHintButtons } from '../../components/shared/PaidHintButtons';
import { WorldFrame, type Room } from '../../components/world/WorldFrame';
import { playSound } from '../../engine/audio';
import {
  moveRun,
  nutsInHand,
  NUT_POINTS,
  openGate,
  startRun,
  stretchOf,
  type RunEvent,
  type RunState,
} from '../../engine/shapeDash';
import { useAnswerMarks } from '../../hooks/useAnswerMarks';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useGameLoop } from '../../hooks/useGameLoop';
import { useTranslation } from '../../i18n/useTranslation';
import { friendsAt, nextFriendAt } from '../../meta/nest';
import { useGameStore } from '../../stores/gameStore';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { GameViewProps } from '../registry';
import type { ShapeDashProblem, ShapeDashStretch } from '../../types/game';
import { GAME_CONFIG } from '../data';
import { moveBits, throwBits, type Bits } from './bits';
import {
  cameraFor,
  fitRun,
  follow,
  placePlate,
  runsAt,
  stripAt,
  type Camera,
  type RunFit,
} from './layout';
import { paintRun } from './paint';
import { NUT_URL, PICTURE_PIXELS, RUN, STRIP, stripBox, stripUrl } from './pictures';
import { ShapeSign } from './ShapeSign';
import { useTouch } from './useTouch';

/** The right shape is seen before the gate opens. */
const OPEN_MS = 450;
/** The levels at which each stretch says what to do. */
const TOLD_TO_LEVEL = 2;
/** How much slower than the walk each strip of bog goes by, along and up. */
const STRIPS = [
  { name: 'far', rate: 0.08, lift: 0.15 },
  { name: 'middle', rate: 0.3, lift: 0.45 },
  { name: 'near', rate: 1, lift: 1 },
] as const;

const SOUNDS = {
  jump: 'hop',
  bounce: 'hop',
  catch: 'take',
  trip: 'tap',
  splash: 'splash',
  sting: 'tap',
  nut: 'nut',
} as const;

interface Kept {
  run: RunState;
  /** The gate the run stands at, until it is solved. */
  at: number | null;
  /** The shape the hint shows there. */
  shown: number | null;
  /** The run's nuts that are in the nest already. */
  nested: number;
}

interface StripsProps {
  fit: RunFit;
  /** Gives the loop each picture to slide. */
  hold: (key: string, picture: HTMLImageElement | null) => void;
}

/**
 * A strip is a row of the same picture, each slid on its own: the browser then keeps one picture of
 * its own size, not one as wide as the whole row.
 */
const Strips: React.FC<StripsProps> = ({ fit, hold }) =>
  STRIPS.flatMap(({ name }) =>
    Array.from({ length: Math.ceil(fit.width / STRIP.width) + 1 }, (_, i) => (
      <img
        key={`${name}-${i}`}
        ref={(picture) => hold(`${name}-${i}`, picture)}
        src={stripUrl(name)}
        alt=""
        draggable={false}
        className="pointer-events-none absolute left-0 max-w-none will-change-transform"
        style={{
          top: fit.ground + stripBox(name).top * fit.scale,
          // A hair over, or a seam shows between two.
          width: STRIP.width * fit.scale + 1,
          height: stripBox(name).height * fit.scale,
        }}
      />
    )),
  );

interface ShapeDashViewProps {
  problem: ShapeDashProblem;
  onAnswer: GameViewProps['onAnswer'];
  soundEnabled: boolean;
  level?: number;
  stars?: number;
  spendStars?: (count: number) => boolean;
  /** While a sheet covers the game the run holds still. */
  paused?: boolean;
}

/** A question of more letters is written smaller, or it would lie over the gate on a small phone. */
const LONG_PROMPT = 48;

export const ShapeDashView: React.FC<ShapeDashViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  level = 1,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const first = useFirstMove();
  /** Who has not run before is told how at any level, and nobody where to before the first stretch is over. */
  const [isNew] = useState(first);
  const hasPassed = usePlaySessionStore((state) => (state.round?.progress ?? 0) > 0);
  const { formatText } = useProfileText();
  const text = t.games.shape_dash;
  const ready = RUN.useReady();
  const stillness = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hints = GAME_CONFIG.shape_dash?.paidHints ?? [];

  /** What the round goes on from when the child leaves it and comes back; written past React. */
  const [kept] = useState(() => {
    const left = keptOf<Kept>('round', problem.uid);
    // The child left while the gate it had solved was opening.
    if (left && left.at === null && left.run.mode === 'gate') openGate(left.run);
    return left ?? { run: startRun(), at: null, shown: null, nested: 0 };
  });
  const keptRef = useRef(kept);
  useEffect(
    () => usePlaySessionStore.getState().keep('round', problem.uid, keptRef.current),
    [problem.uid],
  );

  /** The gate the run stands at; the rest belongs to it. */
  const [at, setAt] = useState(kept.at);
  const [shown, setShown] = useState(kept.shown);
  const [where, setWhere] = useState<ShapeDashStretch['kind'] | null>(null);
  /** What the nest had before this round, and what the squirrel brought home. */
  const [before] = useState(
    () => useGameStore.getState().activeLearnerProfile.meta.nestNuts - kept.nested,
  );
  const [brought, setBrought] = useState<number | null>(null);
  const [said, setSaid] = useState('');
  const gate = at === null ? undefined : problem.gates[at];
  const correct = gate?.shapes.findIndex((shape) => shape.isCorrect) ?? -1;
  const marks = useAnswerMarks(at, correct, soundEnabled, { showRight: false });
  const { right, wrong: shut } = marks;

  const runRef = useRef(kept.run);
  const bitsRef = useRef<Bits>([]);
  const cameraRef = useRef<Camera | null>(null);
  const platesRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stripsRef = useRef(new Map<string, HTMLImageElement>());
  const fitRef = useRef<RunFit | null>(null);
  const openingRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(openingRef.current), []);

  // A gate's answer writes the record; nuts taken after the last one are written on the way out,
  // when a new level has already set the session's score back. The nest gets its nuts then too, if
  // the squirrel did not get home.
  const scoreRef = useRef(0);
  /** Puts in the nest what the squirrel has and has not put there yet; returns all it has. */
  const nest = useCallback(() => {
    const count = nutsInHand(runRef.current);
    useGameStore.getState().addNestNuts(count - keptRef.current.nested);
    // A bee may take some of what the nest already has.
    keptRef.current.nested = Math.max(count, keptRef.current.nested);
    return count;
  }, []);
  useEffect(
    () => () => {
      useGameStore.getState().updateHighScore('shape_dash', scoreRef.current);
      nest();
    },
    [nest],
  );

  const getHome = () => setBrought(nest());

  // Written past React: the nuts come fast, and nothing else on the screen changes with them.
  const nutsRef = useRef<HTMLSpanElement | null>(null);
  const countNuts = (count: HTMLSpanElement | null) => {
    nutsRef.current = count;
    if (count) count.textContent = String(nutsInHand(runRef.current));
  };

  const touch = useTouch(paused);

  const happened = (event: RunEvent) => {
    if (event in SOUNDS) playSound(SOUNDS[event as keyof typeof SOUNDS], soundEnabled);
    if (event === 'nut') {
      usePlaySessionStore.getState().addScore(NUT_POINTS);
      scoreRef.current = usePlaySessionStore.getState().score;
    }
    if (event === 'nut' || event === 'sting') countNuts(nutsRef.current);
    if (event === 'trip') setSaid(text.tripped);
    if (event === 'splash') setSaid(text.fellIn);
    if (event === 'sting') setSaid(text.stung);
    if (event === 'gate') {
      touch.release();
      setAt(runRef.current.gate);
      keptRef.current.at = runRef.current.gate;
      setShown(null);
      keptRef.current.shown = null;
      setSaid('');
      usePlaySessionStore.getState().restartProblemTimer();
    }
    if (event === 'home') getHome();
  };

  const running = at === null;

  const moveOn = (dt: number) => {
    const state = runRef.current;
    const { lost } = state;
    for (const event of moveRun(state, problem, dt, touch.read())) {
      if (!stillness) throwBits(bitsRef.current, event, state, state.lost - lost);
      happened(event);
    }
    moveBits(bitsRef.current, dt);
    const here = stretchOf(state, problem)?.kind ?? null;
    if (here !== where) setWhere(here);
  };

  // The loop runs for the game's whole life and reads what this render holds.
  const paintedRef = useRef<RunFit | null>(null);
  useGameLoop(
    ready,
    (dt) => {
      const state = runRef.current;
      // While the hand shows what to do, the squirrel waits for the child to do it.
      if (!paused && !first) moveOn(dt);
      if (import.meta.env.DEV && canvasRef.current) {
        Object.assign(canvasRef.current, { run: state });
      }
      const fit = fitRef.current;
      const ctx = canvasRef.current?.getContext('2d');
      // Under a sheet nothing moves; only a new screen size is painted again.
      if (!fit || !ctx || (paused && paintedRef.current === fit)) return;
      paintedRef.current = fit;
      const camera = (cameraRef.current ??= cameraFor(fit, state, problem));
      follow(camera, fit, state, problem, dt, stillness);

      const { scale } = fit;
      const pixels = ctx.canvas.width / (fit.width * scale);
      const unit = scale * pixels;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.setTransform(unit, 0, 0, unit, -camera.x * unit, fit.ground * pixels + camera.up * unit);
      paintRun(ctx, {
        state,
        problem,
        camera,
        width: fit.width,
        still: stillness,
        shut,
        shown,
        nest: { before, brought: brought ?? 0 },
        bits: bitsRef.current,
      });
      for (const { name, rate, lift } of STRIPS) {
        const y = camera.up * (stillness ? 1 : lift) * scale;
        for (let i = 0; stripsRef.current.has(`${name}-${i}`); i++) {
          const x = stripAt(i, camera.x, stillness ? 1 : rate) * scale;
          stripsRef.current.get(`${name}-${i}`)!.style.transform = `translate3d(${x}px,${y}px,0)`;
        }
      }
      if (gate && platesRef.current) {
        const x = (gate.x - camera.x) * scale;
        const y = fit.ground + camera.up * scale;
        platesRef.current.style.transform = `translate(${x}px,${y}px)`;
      }
    },
    // A frame that took long moves the run as far as a slow one, not through a stump.
    0.032,
  );

  const areaRef = useRef<HTMLDivElement>(null);
  // Space is a touch while it runs, and at a gate presses the plate the focus is on; a child who taps
  // sees no focus ring.
  const byKeyRef = useRef(false);
  const focusFirst = () =>
    areaRef.current
      ?.querySelector<HTMLElement>('button:not(:disabled)')
      ?.focus({ preventScroll: true });
  useEffect(() => {
    if (ready && !paused && (running || byKeyRef.current)) focusFirst();
  }, [ready, paused, running]);
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== ' ' || paused) return;
      const on = event.target instanceof Element ? event.target.closest('button, input') : null;
      if (on && !areaRef.current?.contains(on)) return;
      byKeyRef.current = true;
      // A key held from the last jump must not pick a plate.
      if (running || event.repeat || !on) event.preventDefault();
      if (event.repeat) return;
      if (running) touch.press('key');
      else if (!on) focusFirst();
    };
    const pointed = () => {
      byKeyRef.current = false;
    };
    window.addEventListener('keydown', press);
    window.addEventListener('pointerdown', pointed);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('pointerdown', pointed);
    };
  }, [paused, running, touch]);

  const pick = (i: number) => {
    const shape = gate?.shapes[i];
    if (!shape || right !== null || shut.includes(i)) return;
    if (!shape.isCorrect) {
      marks.markWrong(i);
      setSaid(text.gateWrong);
      onAnswer(false, { item: gate.contentItemId });
      return;
    }
    const again = marks.markRight(i);
    setSaid(text.gateRight);
    keptRef.current.at = null;
    onAnswer(true, { revealed: again || shown !== null, item: gate.contentItemId });
    openingRef.current = setTimeout(() => {
      openGate(runRef.current);
      setAt(null);
    }, OPEN_MS);
  };

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (!gate || shown !== null || !cost || !spendStars?.(cost)) return;
    setShown(correct);
    keptRef.current.shown = correct;
    setSaid(gate.shapes[correct]?.label ?? '');
    playSound('click', soundEnabled);
  };

  const total = before + (brought ?? 0);
  const next = nextFriendAt(total);
  const atHome =
    friendsAt(total) > friendsAt(before)
      ? text.newFriend
      : `${text.inNest.replace('{count}', String(total))}${next ? ` ${text.nextFriend.replace('{count}', String(next))}` : ''}`;
  const told = where && (level <= TOLD_TO_LEVEL || isNew) ? text.how[where] : null;
  const goal = where === null && !hasPassed ? text.goal : null;
  const prompt = gate ? gate.prompt : brought === null ? (told ?? goal) : atHome;
  const atGate = gate !== undefined && right === null;
  return (
    <div className="absolute inset-0">
      <WorldFrame
        taskKey={problem.uid}
        ready={ready}
        className="bog"
        prompt={
          prompt && (
            <div className="low:flex low:items-center low:gap-3">
              <p
                data-testid="shape-dash-prompt"
                className={`text-balance ${prompt.length > LONG_PROMPT ? 'world-prompt-long' : ''}`}
              >
                {formatText(prompt)}
              </p>
              {gate?.row && (
                <span
                  role="img"
                  aria-label={gate.row.map((shape) => shape.label).join(', ')}
                  className="mt-1 low:mt-0 flex items-center justify-center gap-1"
                >
                  {gate.row.map((shape, i) => (
                    <ShapeSign key={i} shape={shape.type} />
                  ))}
                  <span aria-hidden className="w-6 text-xl font-bold text-ink">
                    ?
                  </span>
                </span>
              )}
            </div>
          )
        }
        status={brought === null ? said : atHome}
        hint={
          atGate && (
            <PaidHintButtons
              hints={hints}
              stars={stars}
              disabled={shown !== null}
              onHintClick={buyHint}
              placement="inline"
            />
          )
        }
      >
        {(screen, safe) => (
          <Walk
            screen={screen}
            safe={safe}
            fitRef={fitRef}
            canvasRef={canvasRef}
            stripsRef={stripsRef}
          >
            {(fit) => (
              <div ref={areaRef} className="absolute inset-0">
                {!gate && (
                  <button
                    type="button"
                    data-testid="shape-dash-touch"
                    aria-label={text.how[where ?? 'stumps']}
                    onPointerDown={(event) => touch.press(event.pointerId)}
                    onContextMenu={(event) => event.preventDefault()}
                    className="absolute inset-0 min-h-0 w-full touch-none outline-none"
                  >
                    <span
                      {...markFirst(first)}
                      className="absolute"
                      style={{ left: runsAt(fit) * fit.scale, top: fit.ground - 30 * fit.scale }}
                    />
                  </button>
                )}
                {!gate && (
                  <p
                    data-testid="shape-dash-nuts"
                    className="world-say pointer-events-none absolute flex min-w-11 flex-col items-center rounded-lg px-1.5 py-1 text-base font-bold leading-none text-ink"
                    style={{ left: safe.left + 12, top: safe.top + 8 }}
                  >
                    <img src={NUT_URL} alt="" className="h-5" />
                    <span className="sr-only">{text.nuts}</span>
                    <span ref={countNuts} />
                  </p>
                )}
                {gate && (
                  <div ref={platesRef} className="absolute left-0 top-0">
                    {gate.shapes.map((shape, i) => {
                      const { size, ...place } = placePlate(fit, i);
                      return (
                        <button
                          key={i}
                          type="button"
                          data-testid={`shape-dash-plate-${i}`}
                          data-qa-correct={import.meta.env.DEV ? shape.isCorrect : undefined}
                          aria-label={shape.label}
                          disabled={right !== null || shut.includes(i)}
                          onClick={() => pick(i)}
                          className="absolute min-h-0 min-w-0 rounded-full"
                          style={{ ...place, width: size, height: size }}
                        >
                          <AnswerBadge mark={marks.markOf(i)} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </Walk>
        )}
      </WorldFrame>
    </div>
  );
};

interface WalkProps {
  screen: { width: number; height: number };
  safe: Room;
  fitRef: React.RefObject<RunFit | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  stripsRef: React.RefObject<Map<string, HTMLImageElement>>;
  children: (fit: RunFit) => React.ReactNode;
}

/** The strips of bog and the canvas over them, laid for this screen. */
const Walk: React.FC<WalkProps> = ({ screen, safe, fitRef, canvasRef, stripsRef, children }) => {
  const { width, height } = screen;
  const fit = fitRun(screen, safe);
  useEffect(() => {
    fitRef.current = fit;
  });

  const hold = (key: string, picture: HTMLImageElement | null) => {
    if (picture) stripsRef.current.set(key, picture);
    else stripsRef.current.delete(key);
  };
  // On a large tablet that is half the canvas to fill, and the pictures are no finer.
  const pixels = Math.min(2, window.devicePixelRatio || 1, PICTURE_PIXELS / fit.scale);
  return (
    <>
      <Strips fit={fit} hold={hold} />
      <canvas
        ref={canvasRef}
        width={Math.round(width * pixels)}
        height={Math.round(height * pixels)}
        className="pointer-events-none absolute inset-0"
        style={{ width, height }}
      />
      {children(fit)}
    </>
  );
};

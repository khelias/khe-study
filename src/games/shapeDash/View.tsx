/**
 * Kujundite jooks in the lit world (ADR 0008): a squirrel runs along a boardwalk over a bog. The child
 * taps to jump, and at each gate the run waits until the right shape is picked.
 */
import React, { useEffect, useRef, useState } from 'react';
import { AnswerBadge } from '../../components/shared/AnswerMark';
import { PaidHintButtons } from '../../components/shared/PaidHintButtons';
import { WorldFrame, type Room } from '../../components/world/WorldFrame';
import { playSound } from '../../engine/audio';
import { NUT_POINTS, openGate, startRun, stepRun, type RunEvent } from '../../engine/shapeDash';
import { useAnswerMarks } from '../../hooks/useAnswerMarks';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { GameViewProps } from '../registry';
import type { ShapeDashProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import { cameraAt, fitRun, placePlates, REACH, stripAt, type RunFit } from './layout';
import { paintRun } from './paint';
import { RUN, STRIP, stripBox, stripUrl } from './pictures';
import { ShapeSign } from './ShapeSign';

/** The right shape is seen before the gate opens. */
const OPEN_MS = 450;
/** The walk's timbers under the boards. */
const UNDER = 62;
/** How much slower than the walk each strip of bog goes by. */
const STRIPS = [
  { name: 'far', rate: 0.12, over: false },
  { name: 'middle', rate: 0.45, over: false },
  { name: 'near', rate: 1, over: true },
] as const;

interface Strips {
  fit: RunFit;
  over: boolean;
  /** Gives the loop each picture to slide. */
  hold: (key: string, picture: HTMLImageElement | null) => void;
}

/**
 * A strip is a row of the same picture, each slid on its own: the browser then keeps one picture of
 * its own size, not one as wide as the whole row.
 */
const Strips: React.FC<Strips> = ({ fit, over, hold }) =>
  STRIPS.filter((strip) => strip.over === over).flatMap(({ name }) =>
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
  stars?: number;
  spendStars?: (count: number) => boolean;
  /** While a sheet covers the game the run holds still. */
  paused?: boolean;
}

export const ShapeDashView: React.FC<ShapeDashViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.games.shape_dash;
  const ready = RUN.useReady();
  const stillness = useMediaQuery('(prefers-reduced-motion: reduce)');
  const hints = GAME_CONFIG.shape_dash?.paidHints ?? [];

  /** The gate the run stands at; the rest belongs to it. */
  const [at, setAt] = useState<number | null>(null);
  const [shown, setShown] = useState<number | null>(null);
  const [jumped, setJumped] = useState(false);
  const [said, setSaid] = useState('');
  const gate = at === null ? undefined : problem.gates[at];
  const correct = gate?.shapes.findIndex((shape) => shape.isCorrect) ?? -1;
  const marks = useAnswerMarks(at, correct, soundEnabled, { showRight: false });
  const { right, wrong: shut } = marks;

  const runRef = useRef(startRun());
  const jumpRef = useRef(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stripsRef = useRef(new Map<string, HTMLImageElement>());
  const fitRef = useRef<RunFit | null>(null);
  const openingRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(openingRef.current), []);

  // A gate's answer writes the record; nuts taken after the last one are written on the way out,
  // when a new level has already set the session's score back.
  const scoreRef = useRef(0);
  useEffect(
    () => () => {
      useGameStore.getState().updateHighScore('shape_dash', scoreRef.current);
    },
    [],
  );

  const happened = (event: RunEvent) => {
    if (event === 'nut') {
      usePlaySessionStore.getState().addScore(NUT_POINTS);
      scoreRef.current = usePlaySessionStore.getState().score;
      playSound('nut', soundEnabled);
    } else if (event === 'jump' || event === 'bounce') {
      playSound('hop', soundEnabled);
      if (event === 'jump') setJumped(true);
    } else if (event === 'stumble') {
      playSound('tap', soundEnabled);
      setSaid(text.stumbled);
    } else if (event === 'gate') {
      setAt(runRef.current.gate);
      setShown(null);
      setSaid('');
      usePlaySessionStore.getState().restartProblemTimer();
    }
  };

  // The loop runs for the game's whole life and reads what this render holds.
  const paintedRef = useRef<RunFit | null>(null);
  const frameRef = useRef<(dt: number) => void>(() => {});
  useEffect(() => {
    frameRef.current = (dt) => {
      const wantsJump = jumpRef.current;
      jumpRef.current = false;
      if (!paused) {
        for (const event of stepRun(runRef.current, problem, dt, wantsJump)) happened(event);
      }
      const fit = fitRef.current;
      const ctx = canvasRef.current?.getContext('2d');
      // Under a sheet nothing moves; only a new screen size is painted again.
      if (!fit || !ctx || (paused && paintedRef.current === fit)) return;
      paintedRef.current = fit;
      if (import.meta.env.DEV) ctx.canvas.dataset.qaX = runRef.current.x.toFixed(1);
      const camera = cameraAt(fit, problem.gates, runRef.current.x);
      const pixels = ctx.canvas.width / (fit.width * fit.scale);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      const unit = fit.scale * pixels;
      ctx.setTransform(unit, 0, 0, unit, -camera * unit, ctx.canvas.height - UNDER * unit);
      paintRun(ctx, {
        state: runRef.current,
        problem,
        camera,
        width: fit.width,
        still: stillness,
        shut,
        shown,
      });
      for (const { name, rate } of STRIPS) {
        for (let i = 0; stripsRef.current.has(`${name}-${i}`); i++) {
          const x = stripAt(i, camera, rate, stillness) * fit.scale;
          stripsRef.current.get(`${name}-${i}`)!.style.transform = `translate3d(${x}px,0,0)`;
        }
      }
    };
  });
  useEffect(() => {
    if (!ready) return;
    let id = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // A frame that took long moves the run as far as a slow one, not through a stump.
      frameRef.current(Math.min(0.032, Math.max(0, now - last) / 1000));
      last = now;
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [ready]);

  const areaRef = useRef<HTMLDivElement>(null);
  const running = at === null;
  // Space jumps, or presses the plate the focus is on; a child who taps sees no focus ring.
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
      if (running) jumpRef.current = true;
      else if (!on) focusFirst();
    };
    const touch = () => {
      byKeyRef.current = false;
    };
    window.addEventListener('keydown', press);
    window.addEventListener('pointerdown', touch);
    return () => {
      window.removeEventListener('keydown', press);
      window.removeEventListener('pointerdown', touch);
    };
  }, [paused, running]);

  const pick = (i: number) => {
    const shape = gate?.shapes[i];
    if (!shape || right !== null || shut.includes(i)) return;
    if (!shape.isCorrect) {
      marks.markWrong(i);
      setSaid(text.gateWrong);
      onAnswer(false);
      return;
    }
    const again = marks.markRight(i);
    setSaid(text.gateRight);
    onAnswer(true, { revealed: again || shown !== null });
    openingRef.current = setTimeout(() => {
      openGate(runRef.current);
      setAt(null);
    }, OPEN_MS);
  };

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (!gate || shown !== null || !cost || !spendStars?.(cost)) return;
    setShown(correct);
    setSaid(gate.shapes[correct]?.label ?? '');
    playSound('click', soundEnabled);
  };

  const prompt = gate ? gate.prompt : jumped ? null : text.tapToJump;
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
                className="text-balance text-xl font-bold leading-tight text-ink"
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
        status={said}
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
            speed={problem.scrollSpeed}
            fitRef={fitRef}
            canvasRef={canvasRef}
            stripsRef={stripsRef}
          >
            {(fit) => (
              <div ref={areaRef} className="absolute inset-0">
                {!gate && (
                  <button
                    type="button"
                    data-testid="shape-dash-jump"
                    aria-label={text.jump}
                    onPointerDown={() => {
                      if (!paused) jumpRef.current = true;
                    }}
                    className="absolute inset-0 min-h-0 w-full touch-manipulation outline-none"
                  />
                )}
                {gate &&
                  placePlates(fit, problem.gates, gate).map((place, i) => {
                    const shape = gate.shapes[i]!;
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
                        style={{
                          left: place.left,
                          top: place.top,
                          width: place.size,
                          height: place.size,
                        }}
                      >
                        <AnswerBadge mark={marks.markOf(i)} />
                      </button>
                    );
                  })}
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
  speed: number;
  fitRef: React.RefObject<RunFit | null>;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  stripsRef: React.RefObject<Map<string, HTMLImageElement>>;
  children: (fit: RunFit) => React.ReactNode;
}

/** The strips and the canvas between them, laid for this screen. */
const Walk: React.FC<WalkProps> = ({
  screen,
  safe,
  speed,
  fitRef,
  canvasRef,
  stripsRef,
  children,
}) => {
  const { width } = screen;
  const fit = fitRun(screen, safe, speed);
  useEffect(() => {
    fitRef.current = fit;
  });

  const hold = (key: string, picture: HTMLImageElement | null) => {
    if (picture) stripsRef.current.set(key, picture);
    else stripsRef.current.delete(key);
  };
  const above = Math.min(fit.ground, REACH * fit.scale);
  const tall = above + UNDER * fit.scale;
  const pixels = Math.min(2, window.devicePixelRatio || 1);
  return (
    <>
      <Strips fit={fit} over={false} hold={hold} />
      <canvas
        ref={canvasRef}
        width={Math.round(width * pixels)}
        height={Math.round(tall * pixels)}
        className="pointer-events-none absolute left-0"
        style={{ top: fit.ground - above, width, height: tall }}
      />
      <Strips fit={fit} over hold={hold} />
      {children(fit)}
    </>
  );
};

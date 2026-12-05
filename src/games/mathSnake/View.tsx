import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { PaidHintButtons } from '../../components/shared';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useSwipe } from '../../hooks/useSwipe';
import {
  directionVectors,
  eliminateWrongApple,
  fitBoard,
  fitBoardSize,
} from '../../engine/mathSnake';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { GAME_CONFIG } from '../data';
import type { Direction, MathSnakeProblem, SnakeCell } from '../../types/game';

interface MathSnakeViewProps {
  problem: MathSnakeProblem;
  onAnswer: (answer: boolean) => void;
  onMove?: (direction: Direction) => void;
  soundEnabled: boolean;
  level?: number;
  gameType?: string;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

const KEY_DIRECTION: Record<string, Direction> = {
  ArrowUp: 'UP',
  w: 'UP',
  W: 'UP',
  ArrowDown: 'DOWN',
  s: 'DOWN',
  S: 'DOWN',
  ArrowLeft: 'LEFT',
  a: 'LEFT',
  A: 'LEFT',
  ArrowRight: 'RIGHT',
  d: 'RIGHT',
  D: 'RIGHT',
};

/** Gap between the strip, the board and the pad, and the stage's edge. */
const GAP = 8;
const EDGE = 12;
/** The top edge leaves the streak line its own row above the sum strip. */
const TOP_EDGE = 28;
/** What the stage measures before it has a size (a test renderer has none). */
const FALLBACK_STAGE = { w: 390, h: 700 };
const FX_MS = 700;

interface Sizes {
  strip: number;
  key: number;
  sum: number;
}

/** The strip, key and sum sizes of the board picked in step 0, by the stage's short side. */
const sizesFor = (short: number): Sizes => {
  if (short <= 360) return { strip: 60, key: 44, sum: 30 };
  if (short >= 700) return { strip: 96, key: 68, sum: 56 };
  return { strip: 68, key: 56, sum: 36 };
};

interface StageLayout {
  portrait: boolean;
  sizes: Sizes;
  /** What is left for the board once the strip and the pad have their share. */
  availW: number;
  availH: number;
}

const layoutFor = (w: number, h: number): StageLayout => {
  const portrait = h >= w;
  const sizes = sizesFor(Math.min(w, h));
  const padW = 3 * sizes.key + 2 * GAP + 4;
  const padH = 2 * sizes.key + GAP + 4;
  const availW = portrait ? w - 2 * EDGE : w - 2 * EDGE - padW - GAP;
  const availH = portrait
    ? h - TOP_EDGE - EDGE - sizes.strip - padH - 2 * GAP
    : h - TOP_EDGE - EDGE - sizes.strip - GAP;
  return { portrait, sizes, availW: Math.max(availW, 1), availH: Math.max(availH, 1) };
};

interface Fx {
  id: number;
  kind: 'right' | 'wrong' | 'crash';
  x: number;
  y: number;
}

/** What the last change of the board looks like: an eat, a wrong eat or a crash. */
const detectFx = (prev: MathSnakeProblem, next: MathSnakeProblem, id: number): Fx | null => {
  if (prev.uid !== next.uid) return null;
  const head = next.snake[0];
  const prevHead = prev.snake[0];
  if (!head || !prevHead) return null;
  const headMoved = head[0] !== prevHead[0] || head[1] !== prevHead[1];
  // A crash puts the snake back on its lane and holds it; a pause holds it where it is.
  if (headMoved && !prev.waiting && next.waiting) {
    const [dx, dy] = directionVectors[prev.queuedDirection ?? prev.direction];
    return { id, kind: 'crash', x: prevHead[0] + 0.5 + dx * 0.5, y: prevHead[1] + 0.5 + dy * 0.5 };
  }
  if (next.snake.length > prev.snake.length) {
    return { id, kind: 'right', x: head[0] + 0.5, y: head[1] + 0.5 };
  }
  // A wrong eat takes the apple away with the head on its cell; the eliminate hint leaves the head where it was.
  if (headMoved && next.apples.length < prev.apples.length) {
    return { id, kind: 'wrong', x: head[0] + 0.5, y: head[1] + 0.5 };
  }
  return null;
};

const starPoints = (cx: number, cy: number): string =>
  Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 === 0 ? 0.4 : 0.17;
    const a = (i * Math.PI) / 8;
    return `${(cx + r * Math.sin(a)).toFixed(3)},${(cy - r * Math.cos(a)).toFixed(3)}`;
  }).join(' ');

const appleFontSize = (value: number): number => {
  const digits = String(Math.abs(value)).length;
  if (digits >= 3) return 0.34;
  return digits === 2 ? 0.4 : 0.46;
};

const SnakeBody: React.FC<{ problem: MathSnakeProblem; glide: boolean }> = ({ problem, glide }) => {
  const { snake, direction, stepMs } = problem;
  const [fx, fy] = directionVectors[direction];
  const px = -fy;
  const py = fx;
  const transition = glide ? `transform ${stepMs}ms linear` : 'none';
  // Drawn from the tail so the head lies on top.
  return (
    <>
      {snake
        .map((cell, index) => ({ cell, index }))
        .reverse()
        .map(({ cell, index }) => {
          const toward = snake[index - 1];
          const isHead = index === 0;
          const last = index === snake.length - 1;
          return (
            <g
              key={index}
              className="snake-seg"
              style={{ transform: `translate(${cell[0]}px, ${cell[1]}px)`, transition }}
              data-qa-seg={import.meta.env.DEV ? `${index}:${cell[0]},${cell[1]}` : undefined}
            >
              {toward && (
                <line
                  className="snake-tube"
                  x1={0.5}
                  y1={0.5}
                  x2={0.5 + toward[0] - cell[0]}
                  y2={0.5 + toward[1] - cell[1]}
                  strokeWidth={0.62}
                  strokeLinecap="round"
                />
              )}
              {last && !isHead && <circle className="snake-band-a" cx={0.5} cy={0.5} r={0.31} />}
              {!isHead && !last && (
                <circle
                  className={index % 2 === 0 ? 'snake-band-b' : 'snake-band-a'}
                  cx={0.5}
                  cy={0.5}
                  r={0.36}
                />
              )}
              {isHead && (
                <>
                  <circle className="snake-band-a" cx={0.5} cy={0.5} r={0.44} />
                  {[-1, 1].map((side) => (
                    <g key={side}>
                      <circle
                        className="snake-eye"
                        cx={0.5 + fx * 0.17 + px * side * 0.2}
                        cy={0.5 + fy * 0.17 + py * side * 0.2}
                        r={0.12}
                      />
                      <circle
                        className="snake-pupil"
                        cx={0.5 + fx * 0.21 + px * side * 0.2}
                        cy={0.5 + fy * 0.21 + py * side * 0.2}
                        r={0.055}
                      />
                    </g>
                  ))}
                </>
              )}
            </g>
          );
        })}
    </>
  );
};

const Apple: React.FC<{ apple: MathSnakeProblem['apples'][number] }> = ({ apple }) => {
  const [x, y] = apple.cell;
  return (
    <g
      transform={`translate(${x} ${y})`}
      data-qa-apple={import.meta.env.DEV ? `${x},${y}` : undefined}
      data-qa-value={import.meta.env.DEV ? apple.value : undefined}
      data-qa-marked={import.meta.env.DEV && apple.marked ? 'true' : undefined}
    >
      {apple.marked && (
        <>
          <circle className="snake-halo" cx={0.5} cy={0.5} r={0.5} />
          <circle className="snake-mark" cx={0.5} cy={0.5} r={0.43} strokeWidth={0.07} />
        </>
      )}
      <path
        className="snake-stem"
        d="M0.5 0.2 L0.5 0.08"
        strokeWidth={0.05}
        strokeLinecap="round"
      />
      <path
        className="snake-leaf"
        d="M0.5 0.12 C0.62 0.02 0.76 0.06 0.8 0.12 C0.7 0.2 0.58 0.2 0.5 0.12Z"
      />
      <circle className="snake-apple" cx={0.5} cy={0.55} r={0.39} />
      <text
        className="snake-apple-num"
        x={0.5}
        y={0.56}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={appleFontSize(apple.value)}
      >
        {apple.value}
      </text>
    </g>
  );
};

const Hand: React.FC<{ problem: MathSnakeProblem }> = ({ problem }) => {
  const head = problem.snake[0];
  if (!head) return null;
  const [dx, dy] = directionVectors[problem.direction];
  const side = head[0] + 2 < problem.cols && head[1] + 2 < problem.rows ? 1 : -1;
  const sx = head[0] + 0.5 - dy * 2 * side;
  const sy = head[1] + 0.5 + dx * 2 * side;
  const ex = dx * 2.4;
  const ey = dy * 2.4;
  const angle = (Math.atan2(ey, ex) * 180) / Math.PI;
  return (
    <g transform={`translate(${sx} ${sy})`} className="snake-hand" aria-hidden="true">
      <line
        className="snake-hand-trail"
        x1={0}
        y1={0}
        x2={ex}
        y2={ey}
        strokeWidth={0.08}
        strokeDasharray="0.18 0.16"
      />
      <polygon
        className="snake-hand-arrow"
        points="0.22,0 -0.12,-0.18 -0.12,0.18"
        transform={`translate(${ex} ${ey}) rotate(${angle})`}
      />
      <g
        className="snake-hand-ring"
        style={{ '--hand-dx': `${ex}px`, '--hand-dy': `${ey}px` } as React.CSSProperties}
      >
        <circle className="snake-touch" cx={0} cy={0} r={0.4} strokeWidth={0.08} />
      </g>
    </g>
  );
};

const PAD_KEYS: Array<{
  dir: Direction;
  Icon: typeof ArrowUp;
  label: 'up' | 'down' | 'left' | 'right';
}> = [
  { dir: 'UP', Icon: ArrowUp, label: 'up' },
  { dir: 'LEFT', Icon: ArrowLeft, label: 'left' },
  { dir: 'DOWN', Icon: ArrowDown, label: 'down' },
  { dir: 'RIGHT', Icon: ArrowRight, label: 'right' },
];

/** An inverted T of four keys; up sits over down, left and right beside it. */
const Pad: React.FC<{ keySize: number; onMove?: (direction: Direction) => void }> = ({
  keySize,
  onMove,
}) => {
  const t = useTranslation();
  return (
    <div className="snake-pad" style={{ '--snake-key': `${keySize}px` } as React.CSSProperties}>
      {PAD_KEYS.map(({ dir, Icon, label }) => (
        <button
          key={dir}
          type="button"
          className={`snake-key snake-key-${label}`}
          aria-label={t.controlPad[label]}
          disabled={!onMove}
          onClick={() => onMove?.(dir)}
        >
          <Icon size={Math.round(keySize * 0.45)} aria-hidden />
        </button>
      ))}
    </div>
  );
};

export const MathSnakeView: React.FC<MathSnakeViewProps> = ({
  problem,
  onMove,
  gameType,
  stars = 0,
  spendStars,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<{ w: number; h: number } | null>(null);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const roundStart = usePlaySessionStore((state) => (state.round?.progress ?? 0) === 0);
  const paidHints = GAME_CONFIG[gameType ?? 'math_snake']?.paidHints ?? [];

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return undefined;
    const measure = (): void => {
      const rect = el.getBoundingClientRect();
      const w = Math.round(rect.width);
      const h = Math.round(rect.height);
      setStage((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const measured = stage !== null && stage.w > 0 && stage.h > 0;
  const { w, h } = measured ? stage : FALLBACK_STAGE;
  const { portrait, sizes, availW, availH } = layoutFor(w, h);
  const fit = fitBoardSize(availW, availH);

  // The board is laid out for the stage while the snake waits before its first step;
  // after that it keeps its shape for the round and only rescales.
  useEffect(() => {
    if (!measured || !problem.waiting || problem.started) return;
    if (fit.cols === problem.cols && fit.rows === problem.rows) return;
    const session = usePlaySessionStore.getState();
    const live = session.problem;
    if (live?.type === 'math_snake') session.setProblem(fitBoard(live, fit.cols, fit.rows));
  }, [measured, problem.waiting, problem.started, problem.cols, problem.rows, fit.cols, fit.rows]);

  const cell = Math.max(1, Math.floor(Math.min(availW / problem.cols, availH / problem.rows)));
  const boardW = cell * problem.cols;
  const boardH = cell * problem.rows;

  // An eat, a wrong eat and a crash each flash once, found by comparing with the board before.
  const [prevProblem, setPrevProblem] = useState(problem);
  const [fx, setFx] = useState<Fx | null>(null);
  const [fxSeq, setFxSeq] = useState(0);
  if (prevProblem !== problem) {
    setPrevProblem(problem);
    const next = detectFx(prevProblem, problem, fxSeq + 1);
    if (next) {
      setFxSeq(fxSeq + 1);
      setFx(next);
    }
  }
  useEffect(() => {
    if (!fx) return undefined;
    const timer = setTimeout(() => setFx(null), FX_MS);
    return () => clearTimeout(timer);
  }, [fx]);

  const move = useCallback((direction: Direction) => onMove?.(direction), [onMove]);
  const direction = problem.direction;
  const tap = useCallback(() => onMove?.(direction), [onMove, direction]);
  const swipe = useSwipe(move, tap);
  // A press on a button is the button's own; only the open stage swipes and taps.
  const ignoreButtons =
    <E extends React.PointerEvent>(handler: (event: E) => void) =>
    (event: E): void => {
      if ((event.target as Element).closest('button')) return;
      handler(event);
    };

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;
      if (event.ctrlKey || event.metaKey || event.altKey || target.closest('[role="dialog"]'))
        return;
      const dir = KEY_DIRECTION[event.key];
      if (!dir || !onMove) return;
      event.preventDefault();
      onMove(dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onMove]);

  const wrongApples = problem.apples.filter((a) => a.value !== problem.math.answer);
  const hintCost = paidHints.find((hint) => hint.id === 'eliminate')?.cost ?? 1;
  const handleHint = (hintId: string): void => {
    if (hintId !== 'eliminate') return;
    const session = usePlaySessionStore.getState();
    const live = session.problem;
    if (live?.type !== 'math_snake') return;
    const eliminated = eliminateWrongApple(live);
    if (!eliminated || !spendStars?.(hintCost)) return;
    session.setProblem(eliminated);
  };

  const equation = problem.math.equation.includes('=')
    ? problem.math.equation
    : `${problem.math.equation} = ?`;
  const glide = !reducedMotion && !problem.waiting;
  const showHand = roundStart && problem.waiting && !problem.started;
  const qa = import.meta.env.DEV;

  return (
    <div
      ref={rootRef}
      className="snake-stage"
      data-qa-waiting={qa ? String(problem.waiting) : undefined}
      onPointerDown={ignoreButtons(swipe.onPointerDown)}
      onPointerMove={swipe.onPointerMove}
      onPointerUp={swipe.onPointerUp}
      onPointerCancel={swipe.onPointerCancel}
    >
      <div className="snake-hill snake-hill-back" aria-hidden="true" />
      <div className="snake-hill snake-hill-front" aria-hidden="true" />
      <div
        className={`snake-layout ${portrait ? 'snake-layout-portrait' : 'snake-layout-landscape'}`}
        style={{ visibility: measured ? 'visible' : 'hidden' }}
      >
        <div className="snake-column" style={{ width: boardW }}>
          <div className="snake-strip" style={{ height: sizes.strip }}>
            <div className="snake-strip-side">
              {paidHints.length > 0 && (
                <PaidHintButtons
                  hints={paidHints}
                  stars={stars}
                  onHintClick={handleHint}
                  disabled={wrongApples.length === 0}
                  placement="inline"
                />
              )}
            </div>
            <p className="snake-sum" style={{ fontSize: sizes.sum }} data-testid="snake-sum">
              {equation.split(/(\?)/).map((part, i) =>
                part === '?' ? (
                  <span key={i} className="snake-unknown">
                    ?
                  </span>
                ) : (
                  <React.Fragment key={i}>{part}</React.Fragment>
                ),
              )}
            </p>
            <div className="snake-strip-side" aria-hidden="true" />
          </div>
          <div
            className="snake-board"
            style={{ width: boardW, height: boardH }}
            data-qa-board={qa ? `${problem.cols}x${problem.rows}` : undefined}
            data-qa-cell={qa ? cell : undefined}
          >
            <svg
              width={boardW}
              height={boardH}
              viewBox={`0 0 ${problem.cols} ${problem.rows}`}
              aria-hidden="true"
            >
              {Array.from({ length: problem.rows }, (_, row) =>
                Array.from({ length: problem.cols }, (_, col) => (
                  <rect
                    key={`${col},${row}`}
                    className={(col + row) % 2 === 0 ? 'snake-moss-a' : 'snake-moss-b'}
                    x={col}
                    y={row}
                    width={1}
                    height={1}
                  />
                )),
              )}
              {problem.walls.map(([x, y]: SnakeCell) => (
                <g key={`wall-${x},${y}`} transform={`translate(${x} ${y})`}>
                  <rect
                    className="snake-stone"
                    x={0.04}
                    y={0.04}
                    width={0.92}
                    height={0.92}
                    rx={0.18}
                  />
                  <rect
                    className="snake-stone-top"
                    x={0.04}
                    y={0.04}
                    width={0.92}
                    height={0.3}
                    rx={0.15}
                  />
                </g>
              ))}
              {problem.apples.map((apple) => (
                <Apple key={`${apple.cell[0]},${apple.cell[1]}`} apple={apple} />
              ))}
              <SnakeBody problem={problem} glide={glide} />
              {showHand && <Hand problem={problem} />}
              {fx?.kind === 'right' && (
                <g key={fx.id} transform={`translate(${fx.x} ${fx.y})`} aria-hidden="true">
                  {Array.from({ length: 8 }, (_, i) => (
                    <circle
                      key={i}
                      className="snake-spark"
                      r={0.07}
                      style={{ '--spark-angle': `${i * 45}deg` } as React.CSSProperties}
                    />
                  ))}
                </g>
              )}
              {fx?.kind === 'wrong' && (
                <circle
                  key={fx.id}
                  className="snake-puff"
                  cx={fx.x}
                  cy={fx.y}
                  r={0.62}
                  strokeWidth={0.06}
                  strokeDasharray="0.12 0.1"
                />
              )}
              {fx?.kind === 'crash' && (
                <polygon key={fx.id} className="snake-crash-star" points={starPoints(fx.x, fx.y)} />
              )}
            </svg>
            {fx?.kind === 'crash' && (
              <div key={fx.id} className="snake-crash-ring" aria-hidden="true" />
            )}
          </div>
        </div>
        <Pad keySize={sizes.key} onMove={onMove} />
      </div>
    </div>
  );
};

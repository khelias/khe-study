import React, { useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react';
import type { MathSnakeProblem, SnakeCell } from '../../types/game';
import { sameCell } from '../../engine/mathSnake';
import { centreline, drawSnake, unwrapCells, wrapOffsets } from './snakePath';

const lerp = (from: number, to: number, t: number): number => from + (to - from) * t;

const Head: React.FC = () => (
  <>
    <path
      className="snake-tongue"
      d="M 0.5 0 L 0.82 0 M 0.82 0 L 0.95 -0.09 M 0.82 0 L 0.95 0.09"
      strokeWidth={0.06}
      strokeLinecap="round"
      fill="none"
    />
    <ellipse className="snake-head-outline" cx={0.1} cy={0} rx={0.58} ry={0.4} />
    <ellipse className="snake-head-skin" cx={0.1} cy={0} rx={0.52} ry={0.34} />
    {[-1, 1].map((side) => (
      <g key={side}>
        <circle className="snake-cheek" cx={-0.1} cy={side * 0.27} r={0.06} />
        <circle className="snake-eye" cx={0.2} cy={side * 0.2} r={0.14} />
        <circle className="snake-pupil" cx={0.25} cy={side * 0.2} r={0.075} />
        <circle className="snake-glint" cx={0.27} cy={side * 0.2 - 0.03} r={0.026} />
        <circle className="snake-nostril" cx={0.55} cy={side * 0.09} r={0.026} />
      </g>
    ))}
  </>
);

/**
 * The snake, drawn as one body that thins to a tail, with a pattern down its
 * back and a head that turns with it. A step is animated here frame by frame:
 * the body slides along its own centre line, so the head, the turns and the
 * tail move together. A snake across the board's edge is drawn again on the
 * other side.
 */
export const SnakeBody: React.FC<{
  problem: MathSnakeProblem;
  /** The cell the tail has just left, to slide through that step; null draws the snake still. */
  prevTail: SnakeCell | null;
  stepMs: number;
}> = ({ problem, prevTail, stepMs }) => {
  const { snake, cols, rows } = problem;
  const art = `snake-art-${useId().replace(/:/g, '')}`;
  const under = useRef<SVGPathElement>(null);
  const skin = useRef<SVGPathElement>(null);
  const spots = useRef<SVGPathElement>(null);
  const head = useRef<SVGGElement>(null);
  // Read when a step starts, so a change of speed waits for the next step instead of restarting this one.
  const stepMsRef = useRef(stepMs);
  useEffect(() => {
    stepMsRef.current = stepMs;
  }, [stepMs]);

  const plan = useMemo(() => {
    const tail = snake[snake.length - 1];
    const line = unwrapCells(prevTail ? [...snake, prevTail] : snake, cols, rows);
    const { samples, at, length } = centreline(line);
    // The tail stays where it was while the snake is still growing.
    const settled = !prevTail || !tail || sameCell(tail, prevTail);
    return {
      samples,
      animated: prevTail !== null,
      from: prevTail ? { start: at[1] ?? 0, end: length } : { start: 0, end: length },
      to: { start: 0, end: settled ? length : (at[at.length - 2] ?? length) },
      offsets: wrapOffsets(line, cols, rows),
    };
  }, [snake, prevTail, cols, rows]);

  useLayoutEffect(() => {
    const paint = (t: number): void => {
      const { samples, from, to } = plan;
      const drawing = drawSnake(samples, lerp(from.start, to.start, t), lerp(from.end, to.end, t));
      under.current?.setAttribute('d', drawing.outline);
      skin.current?.setAttribute('d', drawing.outline);
      spots.current?.setAttribute('d', drawing.spots);
      const { x, y, angle } = drawing.head;
      head.current?.setAttribute('transform', `translate(${x} ${y}) rotate(${angle})`);
    };
    if (!plan.animated) {
      paint(1);
      return undefined;
    }
    paint(0);
    const began = performance.now();
    const duration = stepMsRef.current;
    let frame = 0;
    const tick = (now: number): void => {
      const t = Math.min(1, Math.max(0, (now - began) / duration));
      paint(t);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [plan]);

  const qa = import.meta.env.DEV;
  return (
    <g>
      <defs>
        <g id={art}>
          <path ref={under} className="snake-art-under" transform="translate(0 0.07)" />
          <path ref={skin} className="snake-art-skin" strokeWidth={0.08} strokeLinejoin="round" />
          <path ref={spots} className="snake-art-spots" />
          <g ref={head}>
            <Head />
          </g>
        </g>
      </defs>
      {plan.offsets.map(([ox, oy]) => (
        <use key={`${ox},${oy}`} href={`#${art}`} x={ox} y={oy} />
      ))}
      {qa &&
        snake.map(([x, y], index) => <g key={`qa-${index}`} data-qa-seg={`${index}:${x},${y}`} />)}
    </g>
  );
};
